/**
 * BieberKit
 *
 * @file        packages/transfer/src/engine.ts
 * @description Makes the file of an export in the worker, as the person who asked and with the rights that they have then, and removes it after its time (IO-01, IO-05, Q-10).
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

import { randomUUID } from 'node:crypto';
import * as z from 'zod/mini';
import { requestContext } from '@bieberkit/core';
import type { ServiceRegistry } from '@bieberkit/core';
import { emitEvent, recordAudit, runAsTenant, runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { authorizationFor } from '@bieberkit/http';
import type { Authorizer, Principal, RequestInfo } from '@bieberkit/http';
import { defineJob } from '@bieberkit/queue';
import type { JobContext, JobDef } from '@bieberkit/queue';
import type { Storage } from '@bieberkit/storage';
import type { TransferColumn, TransferContext, TransferDef, TransferExport, XlsxCodec } from './contract.ts';
import { csvFile } from './csv.ts';
import { Transfer, TransferImportState, TransferProblem } from './tables.ts';
import type { TransferRow } from './tables.ts';

export const EXPORT_JOB = 'transfer.export';
export const PRUNE_JOB = 'transfer.prune';
export const EXPORT_REQUESTED = 'transfer.export.requested';

export const DEFAULT_MAX_ROWS = 50_000;
export const DEFAULT_RETENTION_HOURS = 24;
/** The largest file of an export: far above what the most rows make, so that only the rows limit a person. */
const MAX_FILE_BYTES = 512 * 1024 * 1024;
const PAGE = 100;
export const ATTEMPTS = 3;

/** A limit as a number, or as one that is asked at each use, such as a setting that an administrator may change (SET-05). */
export type Limit = number | (() => Promise<number>);

export const limitOf = (limit: Limit | undefined, fallback: number): Promise<number> =>
  typeof limit === 'function' ? limit() : Promise.resolve(limit ?? fallback);

export interface EngineOptions {
  readonly db: Database;
  readonly authorizer?: Authorizer;
  readonly definitions: ReadonlyMap<string, TransferDef>;
  /** Writes the exports in XLSX: `createXlsx` of `@bieberkit/transfer/xlsx`. */
  readonly xlsx: XlsxCodec;
  /** The services of the process, read when a job runs: the modules have booted then. */
  readonly services: () => ServiceRegistry;
  /** Whether the account of a principal is still open. A role stays on an account that is disabled. */
  readonly active?: (principal: Principal) => Promise<boolean>;
  readonly maxRows?: Limit;
  /** The largest file of an import. Defaults to 10 MB. */
  readonly maxFileBytes?: Limit;
  /** The rows of one turn of an import at most. Without it a turn ends by its time. For tests. */
  readonly rowsPerTurn?: number;
}

/** Ends a transfer for a reason that trying again would not change. */
export class Stop extends Error {
  readonly code: string;
  constructor(code: string) {
    super(`The transfer ended: ${code}.`);
    this.code = code;
  }
}

/** Why a transfer ends, or `undefined` for a failure that another try may pass. */
export function endOf(error: unknown): string | undefined {
  if (error instanceof Stop) return error.code;
  const status: unknown = typeof error === 'object' && error !== null ? Reflect.get(error, 'status') : undefined;
  if (status === 401 || status === 403) return 'TRANSFER_FORBIDDEN';
  // What the file itself refuses keeps its code, which says what to do.
  const code: unknown = typeof error === 'object' && error !== null ? Reflect.get(error, 'code') : undefined;
  if (typeof code === 'string' && code.startsWith('TRANSFER_') && typeof status === 'number' && status < 500)
    return code;
  return typeof status === 'number' && status < 500 ? 'TRANSFER_QUERY_REFUSED' : undefined;
}

/** Runs in the folder and the rows of the tenant of a transfer. */
export function inTenant<T>(tenant: string | null | undefined, fn: () => T): T {
  return tenant === null || tenant === undefined ? fn() : runAsTenant(tenant, fn);
}

export const storageOf = (storage: Storage, tenant: string | null | undefined): Storage =>
  tenant === null || tenant === undefined ? storage : storage.tenant;

/** The words of a label in a language, or in the language without its region, or in English. */
function wordIn(label: Readonly<Record<string, string>>, language: string | null | undefined): string | undefined {
  for (const code of [language, language?.split('-')[0], 'en'])
    if (code != null && Object.hasOwn(label, code)) return label[code];
  return undefined;
}

/**
 * Lets the rest of the process run. A database that answers at once, as SQLite does, and the promises around it never give the event
 * loop a turn, so a long job would stall every request and timer of its process until it ends.
 */
export const breathe = (): Promise<void> =>
  new Promise((resolve) => {
    setImmediate(resolve);
  });

export const mayExport = async (def: TransferExport, context: TransferContext): Promise<boolean> =>
  def.permits === undefined ? context.can(def.permission) : def.permits(context);

export async function columnsFor(def: TransferDef, context: TransferContext): Promise<readonly TransferColumn[]> {
  const readable = await def.export?.readable?.(context);
  return readable === undefined ? def.columns : def.columns.filter((column) => readable.has(column.key));
}

const stored = z.object({
  id: z.string(),
  kind: z.enum(['user', 'apiKey', 'service']),
  mfa: z.optional(z.boolean()),
  grants: z.optional(z.array(z.string())),
  tenantId: z.optional(z.string()),
});

export function principalOf(row: Pick<TransferRow, 'principal'>): Principal {
  const { id, kind, mfa, grants, tenantId } = stored.parse(JSON.parse(row.principal));
  return {
    id,
    kind,
    ...(mfa === undefined ? {} : { mfa }),
    ...(grants === undefined ? {} : { grants }),
    ...(tenantId === undefined ? {} : { tenantId }),
  };
}

const queryOf = (row: TransferRow): Record<string, string> =>
  z.record(z.string(), z.string()).parse(JSON.parse(row.queryText));
const idsOf = (row: TransferRow): string[] | undefined =>
  row.idsText === null || row.idsText === undefined ? undefined : z.array(z.string()).parse(JSON.parse(row.idsText));

/** Every row that the export asks for, by pages, and by parts of the ids when it names rows. */
async function rowsOf(
  def: TransferExport,
  context: TransferContext,
  row: TransferRow,
  most: number,
  signal: AbortSignal,
): Promise<Readonly<Record<string, unknown>>[]> {
  const ids = idsOf(row);
  const parts: (string[] | undefined)[] = ids === undefined ? [undefined] : [];
  for (let start = 0; start < (ids?.length ?? 0); start += PAGE) parts.push(ids?.slice(start, start + PAGE));
  const rows: Readonly<Record<string, unknown>>[] = [];
  for (const part of parts) {
    let cursor: string | undefined;
    do {
      signal.throwIfAborted();
      const page = await def.read(
        {
          query: queryOf(row),
          ...(part === undefined ? {} : { ids: part }),
          ...(cursor === undefined ? {} : { cursor }),
          limit: PAGE,
        },
        context,
      );
      rows.push(...page.rows);
      if (rows.length > most) throw new Stop('TRANSFER_TOO_MANY_ROWS');
      cursor = page.nextCursor;
      await breathe();
    } while (cursor !== undefined);
  }
  return rows;
}

/** The name of the file that the person saves: the kind of data and the day. */
export const fileNameOf = (definition: string, at: Date, format: string): string =>
  `${definition.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}-${at.toISOString().slice(0, 10)}.${format}`;

async function end(db: Database, id: string, code: string): Promise<void> {
  await runInUnitOfWork(db, async (em) => {
    await em.nativeUpdate(Transfer, { id }, { state: 'failed', errorCode: code, finishedAt: new Date() });
  });
}

export type NewTransfer = Pick<
  TransferRow,
  | 'tenant'
  | 'userId'
  | 'definition'
  | 'format'
  | 'language'
  | 'queryText'
  | 'idsText'
  | 'principal'
  | 'createdAt'
  | 'expiresAt'
>;

/** Keeps a request for an export and queues it: after the commit, through the outbox (Q-06, MOD-18). */
export async function requestExport(db: Database, input: NewTransfer): Promise<string> {
  return runInTransaction(db, async (em) => {
    const row = em.create(Transfer, { ...input, kind: 'export', state: 'exporting' });
    await em.flush();
    emitEvent(em, { name: EXPORT_REQUESTED, payload: { id: row.id } });
    return row.id;
  });
}

/** What the authorizer answers about the person who asked, in a job: no request, and their principal as it was kept. */
export function contextFor(
  options: EngineOptions,
  row: Pick<TransferRow, 'principal' | 'tenant'>,
  job: Pick<JobContext, 'requestId' | 'log'>,
): TransferContext {
  const principal = principalOf(row);
  const info: RequestInfo = { method: 'POST', path: '/api/v1/transfers', headers: {}, ip: '127.0.0.1' };
  return {
    principal,
    tenantId: row.tenant ?? undefined,
    requestId: job.requestId,
    log: job.log,
    services: options.services(),
    ...authorizationFor(options.authorizer, principal, info),
  };
}

/**
 * Runs `fn` as the person who asked, in their tenant, with a request id of its own: the authorizer keeps what it read for one
 * request, so each time the rights are read again.
 */
export function asAsker<T>(
  row: Pick<TransferRow, 'userId' | 'tenant'>,
  fn: (requestId: string) => Promise<T>,
): Promise<T> {
  const requestId = `transfer-${randomUUID()}`;
  return requestContext.run(
    { requestId, userId: row.userId, ...(row.tenant == null ? {} : { tenantId: row.tenant }) },
    () => inTenant(row.tenant, () => fn(requestId)),
  );
}

async function produce(options: EngineOptions, row: TransferRow, job: JobContext): Promise<void> {
  const { db } = options;
  const context = contextFor(options, row, job);
  const { principal } = context;
  if (principal === undefined) throw new Stop('TRANSFER_FORBIDDEN');
  const found = options.definitions.get(row.definition);
  const def = found?.export;
  if (found === undefined || def === undefined) throw new Stop('TRANSFER_UNKNOWN');
  if (options.active !== undefined && !(await options.active(principal))) throw new Stop('TRANSFER_FORBIDDEN');
  if (!(await mayExport(def, context))) throw new Stop('TRANSFER_FORBIDDEN');
  const columns = await columnsFor(found, context);
  const rows = await rowsOf(def, context, row, await limitOf(options.maxRows, DEFAULT_MAX_ROWS), job.signal);
  const reach = await def.reach?.(context);
  const headers = columns.map((column) => wordIn(column.label, row.language) ?? column.key);
  const values = rows.map((item) => columns.map((column) => item[column.key]));
  const file =
    row.format === 'xlsx'
      ? await options.xlsx.write({
          sheet: wordIn(found.label, row.language) ?? found.name,
          columns: columns.map((column, at) => ({ label: headers[at] ?? column.key, kind: column.kind })),
          rows: values,
        })
      : csvFile(headers, values);
  // After its time the next delivery makes the file, so this one leaves none behind (Q-16).
  job.signal.throwIfAborted();
  // The name cannot be guessed, and is not the id of the transfer, which the caller knows.
  const path = `transfers/${randomUUID()}/${fileNameOf(row.definition, row.createdAt, row.format)}`;
  // The path is kept before the file is written, so that the prune finds the file of a job that died.
  await runInUnitOfWork(db, async (em) => {
    await em.nativeUpdate(Transfer, { id: row.id }, { filePath: path });
  });
  const storage = storageOf(context.services.storage, row.tenant);
  await storage.put(path, file, { visibility: 'private', maxBytes: MAX_FILE_BYTES });
  // The state and the audit entry are written together, or neither.
  const kept = await runInTransaction(db, async (em) => {
    const current = await em.findOne(Transfer, { id: row.id });
    if (current === null) return false;
    em.assign(current, {
      state: 'done',
      rowCount: rows.length,
      columnKeys: JSON.stringify(columns.map((column) => column.key)),
      reach: reach ?? null,
      finishedAt: new Date(),
    });
    // What was asked and how much, never a value: not of a row, and not of a filter, which may hold one.
    recordAudit(em, {
      action: 'transfer.export',
      entity: row.definition,
      recordId: row.id,
      data: { definition: row.definition, format: row.format, rows: rows.length, filters: Object.keys(queryOf(row)) },
    });
    return true;
  });
  // The person deleted the transfer while the file was made.
  if (!kept) await storage.delete(path);
}

async function run(options: EngineOptions, id: string, job: JobContext): Promise<void> {
  const row = await runInUnitOfWork(options.db, (em) => em.findOne(Transfer, { id }));
  // Delivered again after it ended, or deleted while it waited (Q-01).
  if (row === null || row.state !== 'exporting') return;
  await asAsker(row, async (requestId) => {
    try {
      await produce(options, row, { ...job, requestId });
    } catch (error) {
      const code = endOf(error) ?? (job.attempt >= ATTEMPTS ? 'TRANSFER_FAILED' : undefined);
      if (code === undefined) throw error;
      await end(options.db, row.id, code);
      if (code === 'TRANSFER_FAILED') throw error;
    }
  });
}

export function exportJob(options: EngineOptions): JobDef<{ id: string }> {
  return defineJob<{ id: string }>({
    name: EXPORT_JOB,
    // Long jobs have a queue of their own, so that they block no urgent one (Q-03).
    queue: 'reports',
    input: z.object({ id: z.string() }),
    attempts: ATTEMPTS,
    timeoutMs: 15 * 60_000,
    handler: (input, context) => run(options, input.id, context),
  });
}

export interface PruneInput {
  readonly db: Database;
  readonly storage: Storage;
  readonly now?: Date;
}

/** Removes the files and the records of the transfers whose time has passed, and gives how many (IO-05). */
export async function pruneTransfers(input: PruneInput): Promise<number> {
  const now = input.now ?? new Date();
  let removed = 0;
  for (;;) {
    const old = await runInUnitOfWork(input.db, (em) =>
      em.find(Transfer, { expiresAt: { $lt: now } }, { limit: PAGE, orderBy: { id: 'asc' } }),
    );
    for (const row of old) {
      await removeTransfer(input, row);
      removed += 1;
    }
    if (old.length < PAGE) return removed;
  }
}

/** Removes the files of a transfer: the file of an export, or the upload, the source and the failed rows of an import. */
export async function removeFiles(
  input: { readonly db: Database; readonly storage: Storage },
  row: Pick<TransferRow, 'id' | 'tenant' | 'filePath'>,
): Promise<void> {
  const state = await runInUnitOfWork(input.db, (em) => em.findOne(TransferImportState, { transferId: row.id }));
  const paths = [row.filePath, state?.uploadPath, state?.failedPath].filter((path) => path != null);
  await inTenant(row.tenant, async () => {
    const storage = storageOf(input.storage, row.tenant);
    for (const path of paths) if (await storage.exists(path)) await storage.delete(path);
  });
}

/** Removes a transfer with everything of it. The files first: a record with no file is removed again, a file with no record stays. */
export async function removeTransfer(
  input: { readonly db: Database; readonly storage: Storage },
  row: Pick<TransferRow, 'id' | 'tenant' | 'filePath'>,
): Promise<void> {
  await removeFiles(input, row);
  await runInTransaction(input.db, async (em) => {
    await em.nativeDelete(TransferProblem, { transferId: row.id });
    await em.nativeDelete(TransferImportState, { transferId: row.id });
    await em.nativeDelete(Transfer, { id: row.id });
  });
}

export function pruneJob(options: Pick<EngineOptions, 'db' | 'services'>): JobDef<Record<string, never>> {
  return defineJob<Record<string, never>>({
    name: PRUNE_JOB,
    queue: 'default',
    input: z.object({}),
    handler: async () => {
      await pruneTransfers({ db: options.db, storage: options.services().storage });
    },
  });
}
