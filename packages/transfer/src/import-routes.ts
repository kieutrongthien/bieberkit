/**
 * BieberKit
 *
 * @file        packages/transfer/src/import-routes.ts
 * @description The routes of an import: the template, the upload, the dry run, the run, and what a person reads of it (IO-02, IO-05, S-01).
 * @author      Bieber Kieu <kieutrongthien@gmail.com>
 * @copyright   Copyright (c) 2026 Bieber Kieu
 * @license     Apache-2.0
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { Readable } from 'node:stream';
import * as z from 'zod/mini';
import { emitEvent, runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import { defineRoute } from '@bieberkit/http';
import type { RouteContext, RouteDef } from '@bieberkit/http';
import type { ImportColumn, ImportPolicy, TransferDef, TransferImport } from './contract.ts';
import { csvFile } from './csv.ts';
import {
  DEFAULT_RETENTION_HOURS,
  fileNameOf,
  inTenant,
  removeFiles,
  removeTransfer,
  storageOf,
  limitOf,
  type Limit,
} from './engine.ts';
import type { EngineOptions } from './engine.ts';
import {
  fileTooLarge,
  fileUnreadable,
  importForbidden,
  mappingInvalid,
  tooManyOpen,
  transferForbidden,
  transferNotFound,
  transferState,
  unknownTransfer,
} from './errors.ts';
import { auditImport, IMPORT_JOBS, policiesOf, POLICIES, writableOf } from './import-engine.ts';
import { CONTENT_TYPES, DEFAULT_MAX_FILE_BYTES, newPath, sha256Of } from './import-file.ts';
import type { FileFormat } from './import-file.ts';
import {
  byId,
  hasRightsOf,
  keptPrincipal,
  LINK_MS,
  ownedBy,
  ownTransfer,
  principalIn,
  text,
  TRANSFERS_PATH,
} from './route-parts.ts';
import { Transfer, TransferImportState, TransferProblem } from './tables.ts';
import { labelOf } from './translate.ts';
import type { TransferImportRow, TransferRow } from './tables.ts';

const IMPORTS = `${TRANSFERS_PATH}/imports`;
const HOUR_MS = 3_600_000;
/** Imports that are not done, for one person, so that nobody fills the storage with uploads. */
const MAX_OPEN = 5;
const OPEN_STATES = ['uploading', 'inspecting', 'uploaded', 'checking', 'checked', 'running'];
const SHOWN_PROBLEMS = 50;
/** A language of two letters, with a region or without. */
export const LANGUAGE = '^[a-z]{2}(-[A-Z]{2})?$';

export interface ImportRouteOptions extends EngineOptions {
  readonly retentionHours?: Limit;
}

const formatFrom = (name: string): FileFormat | undefined => {
  const lower = name.toLowerCase();
  return lower.endsWith('.csv') ? 'csv' : lower.endsWith('.xlsx') ? 'xlsx' : undefined;
};

const accepted = {
  202: { type: 'object', properties: { data: { type: 'object', properties: { id: text }, required: ['id'] } } },
} as const;

function definitionOf(definitions: ReadonlyMap<string, TransferDef>, name: string): TransferImport {
  const found = definitions.get(name)?.import;
  if (found === undefined) throw unknownTransfer(name);
  return found;
}

/** The policies of the caller now, or the refusal. */
async function permitted(def: TransferImport, context: RouteContext): Promise<readonly ImportPolicy[]> {
  const policies = await policiesOf(def, context);
  if (policies.length === 0) throw importForbidden();
  return policies;
}

/** What `definitions` says of the import of one kind of data, or nothing for a caller who may not import it. */
export async function importView(
  def: TransferImport,
  context: RouteContext,
): Promise<Record<string, unknown> | undefined> {
  const policies = await policiesOf(def, context);
  if (policies.length === 0) return undefined;
  const columns = (await writableOf(def, context)).map((column: ImportColumn) => ({
    key: column.key,
    label: column.label,
    kind: column.kind,
    ...(column.values === undefined ? {} : { values: column.values }),
    required: column.required === true,
  }));
  // The key is named only to a caller who may match by it.
  const matches = policies.some((policy) => policy !== 'fail');
  return { ...(def.key !== undefined && matches ? { key: def.key } : {}), policies, columns };
}

/** The transfer of the caller that is an import, with its state, for a caller who has the rights of who asked. */
async function ownImport(
  options: ImportRouteOptions,
  context: RouteContext,
): Promise<{ row: TransferRow; state: TransferImportRow }> {
  const row = await ownTransfer(options.db, context);
  if (row.kind !== 'import') throw transferNotFound();
  if (!hasRightsOf(row, principalIn(context))) throw transferForbidden();
  const state = await runInUnitOfWork(options.db, (em) => em.findOne(TransferImportState, { transferId: row.id }));
  if (state === null) throw transferNotFound();
  return { row, state };
}

const parsed = (value: string | null | undefined, fallback: unknown): unknown =>
  value == null ? fallback : JSON.parse(value);

function countsOf(row: TransferRow, state: TransferImportRow): Record<string, number> | undefined {
  const rows = row.rowCount ?? 0;
  if (state.runAt != null)
    return {
      rows,
      created: state.createdCount,
      updated: state.updatedCount,
      skipped: state.skippedCount,
      failed: state.failedCount,
    };
  return row.state === 'checked' ? { rows, passed: rows - state.failedCount, failed: state.failedCount } : undefined;
}

/** What `GET /transfers/:id` says of an import. */
export async function importDetail(
  options: ImportRouteOptions,
  row: TransferRow,
  context: RouteContext,
): Promise<Record<string, unknown>> {
  if (!hasRightsOf(row, principalIn(context))) throw transferForbidden();
  const [state, problems] = await runInUnitOfWork(options.db, async (em) => [
    await em.findOne(TransferImportState, { transferId: row.id }),
    await em.find(
      TransferProblem,
      { transferId: row.id },
      { orderBy: { row: 'asc', id: 'asc' }, limit: SHOWN_PROBLEMS },
    ),
  ]);
  if (state === null) throw transferNotFound();
  const counts = countsOf(row, state);
  let failedFile: Record<string, string> | undefined;
  if (state.failedPath != null && ['checked', 'done', 'failed'].includes(row.state)) {
    const path = state.failedPath;
    const name = fileNameOf(`${row.definition}-errors`, row.createdAt, row.format);
    const url = await inTenant(row.tenant, () =>
      storageOf(context.services.storage, row.tenant).signedUrl(path, { ttlMs: LINK_MS, download: name }),
    );
    failedFile = { url, name, expiresAt: new Date(Date.now() + LINK_MS).toISOString() };
  }
  return {
    filename: state.filename,
    headers: parsed(state.headersText, []),
    sample: parsed(state.sampleText, []),
    mapping: parsed(state.mappingText, {}),
    ...(state.policy == null ? {} : { policy: state.policy }),
    ...(counts === undefined ? {} : { counts }),
    processed: state.processed,
    problems: problems.map((problem) => ({
      row: problem.row,
      ...(problem.column == null ? {} : { column: problem.column }),
      code: problem.code,
      message: problem.message,
    })),
    ...(failedFile === undefined ? {} : { failedFile }),
  };
}

/**
 * Cancels an import, or removes it. One that was writing its rows stays, with its counts, so that the person knows what is there;
 * its files go either way.
 */
export async function deleteImport(
  options: ImportRouteOptions,
  row: TransferRow,
  context: RouteContext,
): Promise<void> {
  const input = { db: options.db, storage: context.services.storage };
  if (row.state === 'running') {
    const stopped = await runInTransaction(options.db, async (em) => {
      const moved = await em.nativeUpdate(
        Transfer,
        { id: row.id, state: 'running' },
        { state: 'cancelled', finishedAt: new Date() },
      );
      if (moved === 0) return false;
      // The checkpoint of a row that is being written does not move any more, so that row is rolled back.
      await em.nativeUpdate(TransferImportState, { transferId: row.id }, { phase: 'stopped' });
      await auditImport(em, row);
      await em.flush();
      return true;
    });
    if (stopped) return removeFiles(input, row);
  }
  return removeTransfer(input, row);
}

export function importRoutes(options: ImportRouteOptions): RouteDef[] {
  const { db, definitions } = options;
  const sizeLimit = (): Promise<number> => limitOf(options.maxFileBytes, DEFAULT_MAX_FILE_BYTES);

  const template = defineRoute({
    method: 'GET',
    url: `${TRANSFERS_PATH}/definitions/:name/template`,
    public: true,
    schema: {
      params: { type: 'object', properties: { name: { type: 'string', maxLength: 200 } }, required: ['name'] },
      query: {
        type: 'object',
        properties: {
          format: { type: 'string', enum: ['csv', 'xlsx'] },
          language: { type: 'string', pattern: LANGUAGE },
        },
        required: ['format'],
        additionalProperties: false,
      },
      response: { 200: {} },
    },
    handler: async (context) => {
      principalIn(context);
      const name = String(context.params['name']);
      const def = definitionOf(definitions, name);
      await permitted(def, context);
      const format = context.query['format'] === 'xlsx' ? 'xlsx' : 'csv';
      const language = typeof context.query['language'] === 'string' ? context.query['language'] : undefined;
      const columns = await writableOf(def, context);
      const headers = columns.map((column) => labelOf(column.label, language, column.key));
      const body =
        format === 'csv'
          ? Buffer.from(csvFile(headers, []))
          : Buffer.from(
              await options.xlsx.write({
                sheet: name,
                columns: columns.map((column, at) => ({ label: headers[at] ?? column.key, kind: column.kind })),
                rows: [],
              }),
            );
      const filename = fileNameOf(`${name}-template`, new Date(), format);
      context.header('content-type', format === 'csv' ? 'text/csv; charset=utf-8' : CONTENT_TYPES.xlsx);
      context.header('content-disposition', `attachment; filename="${filename}"`);
      context.header('x-content-type-options', 'nosniff');
      return Readable.from([body]);
    },
  });

  const begin = defineRoute({
    method: 'POST',
    url: IMPORTS,
    public: true,
    schema: {
      body: {
        type: 'object',
        properties: {
          definition: { type: 'string', maxLength: 200 },
          filename: { type: 'string', minLength: 1, maxLength: 200 },
          size: { type: 'integer', minimum: 1 },
          language: { type: 'string', pattern: LANGUAGE },
        },
        required: ['definition', 'filename', 'size'],
        additionalProperties: false,
      },
      response: {
        201: {
          type: 'object',
          properties: {
            data: {
              type: 'object',
              properties: {
                id: text,
                upload: {
                  type: 'object',
                  properties: {
                    url: text,
                    method: text,
                    headers: { type: 'object', additionalProperties: text },
                    expiresAt: text,
                  },
                  required: ['url', 'method', 'headers', 'expiresAt'],
                },
              },
              required: ['id', 'upload'],
            },
          },
          required: ['data'],
        },
      },
    },
    handler: async (context) => {
      const principal = principalIn(context);
      const body = z
        .object({ definition: z.string(), filename: z.string(), size: z.number(), language: z.optional(z.string()) })
        .parse(context.body);
      await permitted(definitionOf(definitions, body.definition), context);
      const format = formatFrom(body.filename);
      if (format === undefined)
        throw fileUnreadable('An import is a file that ends in .csv or .xlsx.', 'Save the file as CSV UTF-8 or XLSX.');
      const maxBytes = await sizeLimit();
      if (body.size > maxBytes) throw fileTooLarge(`The file is larger than ${String(maxBytes)} bytes.`);
      const open = await runInUnitOfWork(db, (em) =>
        em.count(Transfer, {
          ...ownedBy(principal, context.tenantId),
          kind: 'import',
          state: { $in: OPEN_STATES },
        }),
      );
      if (open >= MAX_OPEN) throw tooManyOpen(MAX_OPEN);
      const uploadPath = newPath(`upload.${format}`);
      const upload = await storageOf(context.services.storage, context.tenantId).signedUploadUrl(uploadPath, {
        contentType: CONTENT_TYPES[format],
        size: body.size,
        maxBytes,
      });
      const retention = (await limitOf(options.retentionHours, DEFAULT_RETENTION_HOURS)) * HOUR_MS;
      const now = new Date();
      const id = await runInTransaction(db, async (em) => {
        const row = em.create(Transfer, {
          tenant: context.tenantId ?? null,
          userId: principal.id,
          kind: 'import',
          definition: body.definition,
          format,
          language: body.language ?? null,
          state: 'uploading',
          queryText: '{}',
          principal: keptPrincipal(principal),
          createdAt: now,
          expiresAt: new Date(now.getTime() + retention),
        });
        await em.flush();
        em.create(TransferImportState, {
          transferId: row.id,
          filename: body.filename,
          uploadPath,
          size: body.size,
          processed: 0,
          createdCount: 0,
          updatedCount: 0,
          skippedCount: 0,
          failedCount: 0,
        });
        await em.flush();
        return row.id;
      });
      context.status(201);
      return {
        data: {
          id,
          upload: {
            url: upload.url,
            method: upload.method,
            headers: upload.headers,
            expiresAt: new Date(upload.expiresAt).toISOString(),
          },
        },
      };
    },
  });

  const uploaded = defineRoute({
    method: 'POST',
    url: `${IMPORTS}/:id/uploaded`,
    public: true,
    schema: { params: byId, body: { type: 'object', additionalProperties: false }, response: accepted },
    handler: async (context) => {
      const { row, state } = await ownImport(options, context);
      if (row.state !== 'uploading') throw transferState();
      await permitted(definitionOf(definitions, row.definition), context);
      const storage = storageOf(context.services.storage, row.tenant);
      await storage.confirmUpload(state.uploadPath, { visibility: 'private', maxBytes: await sizeLimit() });
      // Away from the name that the upload link writes to, so that what is checked is what runs (S-01).
      const path = newPath(`source.${row.format}`);
      await storage.move(state.uploadPath, path);
      const sha256 = sha256Of(await storage.get(path));
      const moved = await runInTransaction(db, async (em) => {
        const count = await em.nativeUpdate(
          Transfer,
          { id: row.id, state: 'uploading' },
          { state: 'inspecting', filePath: path },
        );
        if (count === 0) return false;
        await em.nativeUpdate(TransferImportState, { transferId: row.id }, { sha256 });
        emitEvent(em, { name: IMPORT_JOBS.inspect.event, payload: { id: row.id } });
        await em.flush();
        return true;
      });
      if (!moved) {
        await storage.delete(path);
        throw transferState();
      }
      context.status(202);
      return { data: { id: row.id } };
    },
  });

  const check = defineRoute({
    method: 'POST',
    url: `${IMPORTS}/:id/check`,
    public: true,
    schema: {
      params: byId,
      body: {
        type: 'object',
        properties: {
          mapping: { type: 'object', maxProperties: 200, additionalProperties: { type: 'integer', minimum: 0 } },
          policy: { type: 'string', enum: [...POLICIES] },
          // The language of the admin now, in which what is wrong with the rows is said. Without it, the one it was sent with.
          language: { type: 'string', pattern: LANGUAGE },
        },
        required: ['mapping', 'policy'],
        additionalProperties: false,
      },
      response: accepted,
    },
    handler: async (context) => {
      const principal = principalIn(context);
      const { row, state } = await ownImport(options, context);
      if (row.state !== 'uploaded' && row.state !== 'checked') throw transferState();
      const def = definitionOf(definitions, row.definition);
      const policies = await permitted(def, context);
      const sent: unknown = Reflect.get(Object(context.body), 'policy');
      const policy = policies.find((candidate) => candidate === sent);
      if (policy === undefined) throw importForbidden();
      const columns = await writableOf(def, context);
      const mapping = checkedMapping(
        Object.entries(Object(Reflect.get(Object(context.body), 'mapping'))),
        columns,
        z.array(z.string()).parse(JSON.parse(state.headersText ?? '[]')).length,
        policy === 'fail' ? undefined : def.key,
      );
      const language: unknown = Reflect.get(Object(context.body), 'language');
      const moved = await runInTransaction(db, async (em) => {
        const count = await em.nativeUpdate(
          Transfer,
          { id: row.id, state: row.state },
          {
            state: 'checking',
            principal: keptPrincipal(principal),
            errorCode: null,
            ...(typeof language === 'string' ? { language } : {}),
          },
        );
        if (count === 0) return false;
        await em.nativeUpdate(
          TransferImportState,
          { transferId: row.id },
          {
            mappingText: JSON.stringify(mapping),
            policy,
            phase: 'check',
            processed: 0,
            failedCount: 0,
            failedPath: null,
          },
        );
        await em.nativeDelete(TransferProblem, { transferId: row.id });
        emitEvent(em, { name: IMPORT_JOBS.check.event, payload: { id: row.id } });
        await em.flush();
        return true;
      });
      if (!moved) throw transferState();
      // The file of the failed rows of the check before.
      const before = state.failedPath;
      if (before != null) {
        const storage = storageOf(context.services.storage, row.tenant);
        if (await storage.exists(before)) await storage.delete(before);
      }
      context.status(202);
      return { data: { id: row.id } };
    },
  });

  const run = defineRoute({
    method: 'POST',
    url: `${IMPORTS}/:id/run`,
    public: true,
    schema: { params: byId, body: { type: 'object', additionalProperties: false }, response: accepted },
    handler: async (context) => {
      const principal = principalIn(context);
      const { row, state } = await ownImport(options, context);
      if (row.state !== 'checked') throw transferState();
      const policies = await permitted(definitionOf(definitions, row.definition), context);
      if (!policies.some((candidate) => candidate === state.policy)) throw importForbidden();
      if ((row.rowCount ?? 0) - state.failedCount <= 0) throw transferState();
      const moved = await runInTransaction(db, async (em) => {
        // Only one of two calls at once finds it checked.
        const count = await em.nativeUpdate(
          Transfer,
          { id: row.id, state: 'checked' },
          { state: 'running', principal: keptPrincipal(principal) },
        );
        if (count === 0) return false;
        await em.nativeUpdate(
          TransferImportState,
          { transferId: row.id },
          { phase: 'run', processed: 0, createdCount: 0, updatedCount: 0, skippedCount: 0, runAt: new Date() },
        );
        emitEvent(em, { name: IMPORT_JOBS.run.event, payload: { id: row.id } });
        await em.flush();
        return true;
      });
      if (!moved) throw transferState();
      context.status(202);
      return { data: { id: row.id } };
    },
  });

  return [template, begin, uploaded, check, run];
}

/** The mapping that the person chose, only when each column is one that they may write and each header is taken once. */
function checkedMapping(
  entries: readonly (readonly [string, unknown])[],
  columns: readonly ImportColumn[],
  headers: number,
  key: string | undefined,
): Record<string, number> {
  const known = new Set(columns.map((column) => column.key));
  const taken = new Set<number>();
  const mapping = new Map<string, number>();
  for (const [column, at] of entries) {
    if (!known.has(column)) throw mappingInvalid(`"${column.slice(0, 80)}" is not a column that you may import.`);
    if (typeof at !== 'number' || !Number.isInteger(at) || at < 0 || at >= headers || taken.has(at))
      throw mappingInvalid('Each column takes one column of the file, and each of those is taken once.');
    taken.add(at);
    mapping.set(column, at);
  }
  const missing = columns.filter((column) => column.required === true && !mapping.has(column.key));
  if (missing.length > 0) throw mappingInvalid(`Map ${missing.map((column) => column.key).join(', ')}.`);
  if (key !== undefined && !mapping.has(key)) throw mappingInvalid(`Map ${key}, by which records are matched.`);
  return Object.fromEntries(mapping);
}
