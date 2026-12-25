/**
 * BieberKit
 *
 * @file        packages/transfer/src/routes.ts
 * @description The routes of the exports: what may be exported, asking for one, and the transfers of the caller (IO-01, IO-05).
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

import { z } from 'zod';
import { MAX_CURSOR_LENGTH, decodeCursor, encodeCursor, pageSize } from '@bieberkit/data';
import { recordAudit, runInUnitOfWork } from '@bieberkit/data/orm';
import { defineRoute } from '@bieberkit/http';
import type { RouteContext, RouteDef } from '@bieberkit/http';
import {
  columnsFor,
  DEFAULT_RETENTION_HOURS,
  fileNameOf,
  inTenant,
  mayExport,
  removeTransfer,
  requestExport,
  storageOf,
  limitOf,
  type Limit,
} from './engine.ts';
import type { EngineOptions } from './engine.ts';
import { transferForbidden, unknownTransfer } from './errors.ts';
import { deleteImport, importDetail, importRoutes, importView, LANGUAGE } from './import-routes.ts';
import {
  byId,
  hasRightsOf,
  isOpen,
  keptPrincipal,
  LINK_MS,
  ownedBy,
  ownTransfer,
  principalIn,
  text,
  TRANSFERS_PATH,
} from './route-parts.ts';
import { Transfer } from './tables.ts';
import type { TransferRow } from './tables.ts';

const HOUR_MS = 3_600_000;
const MAX_IDS = 1000;

export interface RouteOptions extends EngineOptions {
  readonly retentionHours?: Limit;
}

const view = {
  type: 'object',
  properties: {
    id: text,
    kind: text,
    definition: text,
    format: text,
    state: text,
    rows: { type: 'integer' },
    createdAt: text,
    finishedAt: text,
    expiresAt: text,
    file: {
      type: 'object',
      properties: { url: text, name: text, expiresAt: text },
      required: ['url', 'name', 'expiresAt'],
    },
    error: { type: 'object', properties: { code: text }, required: ['code'] },
    // Of an import.
    filename: text,
    headers: { type: 'array', items: text },
    sample: { type: 'array', items: { type: 'array', items: text } },
    mapping: { type: 'object', additionalProperties: { type: 'integer' } },
    policy: text,
    counts: { type: 'object', additionalProperties: { type: 'integer' } },
    processed: { type: 'integer' },
    problems: {
      type: 'array',
      items: {
        type: 'object',
        properties: { row: { type: 'integer' }, column: text, code: text, message: text },
        required: ['row', 'code', 'message'],
      },
    },
    failedFile: {
      type: 'object',
      properties: { url: text, name: text, expiresAt: text },
      required: ['url', 'name', 'expiresAt'],
    },
  },
  required: ['id', 'kind', 'definition', 'format', 'state', 'createdAt', 'expiresAt'],
} as const;

const viewOf = (row: TransferRow): Record<string, unknown> => ({
  id: row.id,
  kind: row.kind,
  definition: row.definition,
  format: row.format,
  state: row.state,
  ...(row.rowCount == null ? {} : { rows: row.rowCount }),
  createdAt: row.createdAt.toISOString(),
  ...(row.finishedAt == null ? {} : { finishedAt: row.finishedAt.toISOString() }),
  expiresAt: row.expiresAt.toISOString(),
  ...(row.errorCode == null ? {} : { error: { code: row.errorCode } }),
});

const asBody = z.object({
  definition: z.string(),
  format: z.enum(['csv', 'xlsx']),
  language: z.optional(z.string()),
  query: z.optional(z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]))),
  ids: z.optional(z.array(z.string())),
});

/**
 * Whether the caller may have the file of a transfer now. It holds what was read when it was made, so the caller must still be
 * allowed all of it: the export, every column, and every row. A key must have been the maker's, with no permission that the key
 * that asks lacks: a key does not fetch what a person exported with the rights of their roles.
 */
async function mayHave(options: RouteOptions, row: TransferRow, context: RouteContext): Promise<boolean> {
  if (!hasRightsOf(row, principalIn(context))) return false;
  const found = options.definitions.get(row.definition);
  const def = found?.export;
  if (found === undefined || def === undefined || !(await mayExport(def, context))) return false;
  const readable = new Set((await columnsFor(found, context)).map((column) => column.key));
  if (
    !z
      .array(z.string())
      .parse(JSON.parse(row.columnKeys ?? '[]'))
      .every((key) => readable.has(key))
  )
    return false;
  const reach = await def.reach?.(context);
  return reach === undefined || reach === (row.reach ?? undefined);
}

export function transferRoutes(options: RouteOptions): RouteDef[] {
  const { db, definitions } = options;

  const definitionsRoute = defineRoute({
    method: 'GET',
    url: `${TRANSFERS_PATH}/definitions`,
    public: true,
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: text,
                  label: isOpen,
                  export: { type: 'boolean' },
                  columns: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: { key: text, label: isOpen, kind: text },
                      required: ['key', 'label', 'kind'],
                    },
                  },
                  import: {
                    type: 'object',
                    properties: {
                      key: text,
                      policies: { type: 'array', items: text },
                      columns: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            key: text,
                            label: isOpen,
                            kind: text,
                            values: { type: 'array', items: text },
                            required: { type: 'boolean' },
                          },
                          required: ['key', 'label', 'kind', 'required'],
                        },
                      },
                    },
                    required: ['policies', 'columns'],
                  },
                },
                required: ['name', 'label', 'export', 'columns'],
              },
            },
          },
          required: ['data'],
        },
      },
    },
    handler: async (context) => {
      principalIn(context);
      const data: Record<string, unknown>[] = [];
      for (const def of definitions.values()) {
        const exports = def.export !== undefined && (await mayExport(def.export, context));
        const imports = def.import === undefined ? undefined : await importView(def.import, context);
        if (!exports && imports === undefined) continue;
        data.push({
          name: def.name,
          label: def.label,
          export: exports,
          columns: exports ? await columnsFor(def, context) : [],
          ...(imports === undefined ? {} : { import: imports }),
        });
      }
      return { data };
    },
  });

  const create = defineRoute({
    method: 'POST',
    url: `${TRANSFERS_PATH}/exports`,
    public: true,
    schema: {
      body: {
        type: 'object',
        properties: {
          definition: { type: 'string', maxLength: 200 },
          format: { type: 'string', enum: ['csv', 'xlsx'] },
          language: { type: 'string', pattern: LANGUAGE },
          query: {
            type: 'object',
            maxProperties: 30,
            additionalProperties: { type: ['string', 'number', 'boolean'], maxLength: 1000 },
          },
          ids: { type: 'array', maxItems: MAX_IDS, items: { type: 'string', format: 'uuid' } },
        },
        required: ['definition', 'format'],
        additionalProperties: false,
      },
      response: {
        202: {
          type: 'object',
          properties: { data: { type: 'object', properties: { id: text }, required: ['id'] } },
          required: ['data'],
        },
      },
    },
    handler: async (context) => {
      const principal = principalIn(context);
      const body = asBody.parse(context.body);
      const def = definitions.get(body.definition)?.export;
      if (def === undefined) throw unknownTransfer(body.definition);
      if (!(await mayExport(def, context))) throw transferForbidden();
      const query = Object.fromEntries(Object.entries(body.query ?? {}).map(([key, value]) => [key, String(value)]));
      // One row is read now, so that a query that the caller may not make is refused to their face, with the reason.
      await def.read({ query, ...(body.ids === undefined ? {} : { ids: body.ids.slice(0, 1) }), limit: 1 }, context);
      const userId = principal.id;
      const retention = (await limitOf(options.retentionHours, DEFAULT_RETENTION_HOURS)) * HOUR_MS;
      const now = new Date();
      const id = await requestExport(db, {
        tenant: context.tenantId ?? null,
        userId,
        definition: body.definition,
        format: body.format,
        language: body.language ?? null,
        queryText: JSON.stringify(query),
        idsText: body.ids === undefined ? null : JSON.stringify(body.ids),
        principal: keptPrincipal(principal),
        createdAt: now,
        expiresAt: new Date(now.getTime() + retention),
      });
      context.status(202);
      return { data: { id } };
    },
  });

  const list = defineRoute({
    method: 'GET',
    url: TRANSFERS_PATH,
    public: true,
    schema: {
      query: {
        type: 'object',
        properties: {
          pageSize: { type: 'integer', minimum: 1 },
          cursor: { type: 'string', maxLength: MAX_CURSOR_LENGTH },
          kind: { type: 'string', enum: ['export', 'import'] },
          definition: { type: 'string', maxLength: 200 },
        },
        additionalProperties: false,
      },
      response: {
        200: {
          type: 'object',
          properties: {
            data: { type: 'array', items: view },
            meta: {
              type: 'object',
              properties: { pageSize: { type: 'integer' }, nextCursor: { type: ['string', 'null'] } },
              required: ['pageSize', 'nextCursor'],
            },
          },
          required: ['data', 'meta'],
        },
      },
    },
    handler: async (context) => {
      const principal = principalIn(context);
      const size = pageSize(context.query['pageSize'], 20);
      const cursor = context.query['cursor'];
      const after = typeof cursor === 'string' && cursor !== '' ? String(decodeCursor(cursor)[0]) : undefined;
      const { kind, definition } = context.query;
      const rows = await runInUnitOfWork(db, (em) =>
        em.find(
          Transfer,
          {
            ...ownedBy(principal, context.tenantId),
            ...(typeof kind === 'string' ? { kind } : {}),
            ...(typeof definition === 'string' ? { definition } : {}),
            ...(after === undefined ? {} : { id: { $lt: after } }),
          },
          { orderBy: { id: 'desc' }, limit: size + 1 },
        ),
      );
      const shown = rows.slice(0, size);
      const last = shown.at(-1);
      return {
        data: shown.map(viewOf),
        meta: {
          pageSize: size,
          nextCursor: rows.length > size && last !== undefined ? encodeCursor([last.id]) : null,
        },
      };
    },
  });

  const one = defineRoute({
    method: 'GET',
    url: `${TRANSFERS_PATH}/:id`,
    public: true,
    schema: {
      params: byId,
      response: { 200: { type: 'object', properties: { data: view }, required: ['data'] } },
    },
    handler: async (context) => {
      const row = await ownTransfer(db, context);
      if (row.kind === 'import') return { data: { ...viewOf(row), ...(await importDetail(options, row, context)) } };
      if (row.state !== 'done' || row.filePath == null) return { data: viewOf(row) };
      if (!(await mayHave(options, row, context))) throw transferForbidden();
      const path = row.filePath;
      const name = fileNameOf(row.definition, row.createdAt, row.format);
      const url = await inTenant(row.tenant, () =>
        storageOf(context.services.storage, row.tenant).signedUrl(path, { ttlMs: LINK_MS, download: name }),
      );
      await runInUnitOfWork(db, async (em) => {
        recordAudit(em, {
          action: 'transfer.export',
          entity: row.definition,
          recordId: row.id,
          data: { definition: row.definition, format: row.format, rows: row.rowCount, link: true },
        });
        await em.flush();
      });
      return {
        data: { ...viewOf(row), file: { url, name, expiresAt: new Date(Date.now() + LINK_MS).toISOString() } },
      };
    },
  });

  const remove = defineRoute({
    method: 'DELETE',
    url: `${TRANSFERS_PATH}/:id`,
    public: true,
    schema: { params: byId, response: { 204: { type: 'null' } } },
    handler: async (context) => {
      const row = await ownTransfer(db, context);
      if (row.kind === 'import') await deleteImport(options, row, context);
      else await removeTransfer({ db, storage: context.services.storage }, row);
      context.status(204);
      return undefined;
    },
  });

  return [definitionsRoute, create, list, one, remove, ...importRoutes(options)];
}
