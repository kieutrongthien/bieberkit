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
import { decodeCursor, encodeCursor, isUuid, pageSize } from '@bieberkit/data';
import { recordAudit, runInUnitOfWork } from '@bieberkit/data/orm';
import { defineRoute } from '@bieberkit/http';
import type { Principal, RouteContext, RouteDef } from '@bieberkit/http';
import {
  columnsFor,
  DEFAULT_RETENTION_HOURS,
  fileNameOf,
  inTenant,
  mayExport,
  principalOf,
  requestExport,
  storageOf,
} from './engine.ts';
import type { EngineOptions } from './engine.ts';
import { transferForbidden, transferNotFound, unauthenticated, unknownTransfer } from './errors.ts';
import { Transfer } from './tables.ts';
import type { TransferRow } from './tables.ts';

export const TRANSFERS_PATH = '/api/v1/transfers';

const LINK_MS = 5 * 60_000;
const HOUR_MS = 3_600_000;
const MAX_IDS = 1000;
/** A language of two letters, with a region or without. */
const LANGUAGE = '^[a-z]{2}(-[A-Z]{2})?$';

export interface RouteOptions extends EngineOptions {
  readonly retentionHours?: number;
}

/**
 * The routes name no permission, because it is that of the kind of data that is asked for: each handler asks for a principal and
 * then asks the authorizer. The sign in rules and the check of the origin run for them as for every route.
 */
function principalIn(context: RouteContext): Principal {
  if (context.principal === undefined) throw unauthenticated();
  return context.principal;
}

const isOpen = { type: 'object', additionalProperties: true } as const;
const text = { type: 'string' } as const;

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
  },
  required: ['id', 'kind', 'definition', 'format', 'state', 'createdAt', 'expiresAt'],
} as const;

const byId = { type: 'object', properties: { id: { type: 'string', maxLength: 64 } }, required: ['id'] } as const;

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

/** What the transfers of the caller are matched by: the person and the tenant that asked, within their time. */
const ownedBy = (principal: Principal, tenantId: string | undefined): Record<string, unknown> => ({
  userId: principal.id,
  tenant: tenantId ?? null,
  expiresAt: { $gt: new Date() },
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
  const principal = principalIn(context);
  const maker = principalOf(row);
  if (principal.grants !== undefined) {
    const held = new Set(principal.grants);
    if (maker.grants === undefined || !maker.grants.every((grant) => held.has(grant))) return false;
  }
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
  const retention = (options.retentionHours ?? DEFAULT_RETENTION_HOURS) * HOUR_MS;

  const own = async (context: RouteContext): Promise<TransferRow> => {
    const principal = principalIn(context);
    const id = String(context.params['id']);
    const row = isUuid(id)
      ? await runInUnitOfWork(db, (em) => em.findOne(Transfer, { id, ...ownedBy(principal, context.tenantId) }))
      : null;
    if (row === null) throw transferNotFound();
    return row;
  };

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
        if (def.export === undefined || !(await mayExport(def.export, context))) continue;
        data.push({ name: def.name, label: def.label, export: true, columns: await columnsFor(def, context) });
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
      const { id: userId, kind, mfa, grants, tenantId } = principal;
      const now = new Date();
      const id = await requestExport(db, {
        tenant: context.tenantId ?? null,
        userId,
        definition: body.definition,
        format: body.format,
        language: body.language ?? null,
        queryText: JSON.stringify(query),
        idsText: body.ids === undefined ? null : JSON.stringify(body.ids),
        // What the authorizer reads, and no session: a session id is a credential in spirit.
        principal: JSON.stringify({ id: userId, kind, mfa, grants, tenantId }),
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
        properties: { pageSize: { type: 'integer', minimum: 1 }, cursor: { type: 'string', maxLength: 1024 } },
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
      const rows = await runInUnitOfWork(db, (em) =>
        em.find(
          Transfer,
          { ...ownedBy(principal, context.tenantId), ...(after === undefined ? {} : { id: { $lt: after } }) },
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
      const row = await own(context);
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
      const row = await own(context);
      if (row.filePath != null) {
        const path = row.filePath;
        await inTenant(row.tenant, async () => {
          const storage = storageOf(context.services.storage, row.tenant);
          if (await storage.exists(path)) await storage.delete(path);
        });
      }
      await runInUnitOfWork(db, async (em) => {
        await em.nativeDelete(Transfer, { id: row.id });
      });
      context.status(204);
      return undefined;
    },
  });

  return [definitionsRoute, create, list, one, remove];
}
