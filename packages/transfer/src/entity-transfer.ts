/**
 * BieberKit
 *
 * @file        packages/transfer/src/entity-transfer.ts
 * @description The export of every entity with a list: read through the list route of the API, so that its rules are those of the API (IO-01).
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

import { apiFields } from '@bieberkit/data/schema';
import type { FieldDef } from '@bieberkit/data';
import { entityOfSchema } from '@bieberkit/data/orm';
import type { Database, OrmSchema } from '@bieberkit/data/orm';
import { entityPath, entityRoutes, entityWriter, permissionOf, ValidationFailed } from '@bieberkit/http';
import type { RouteContext, RouteDef } from '@bieberkit/http';
import type { ColumnKind, ReadInput, ReadPage, TransferColumn, TransferContext, TransferDef } from './contract.ts';
import { entityImport } from './entity-import.ts';

/** What a person may put in the query of a list: its filters, its search, its order and its language. */
const ALLOWED = /^(?:filter\[[A-Za-z][A-Za-z0-9]*\]\[(?:eq|ne|in|lt|lte|gt|gte|null)\]|sort|q|locale)$/;

const KINDS: Readonly<Partial<Record<FieldDef['kind'], ColumnKind>>> = {
  int: 'integer',
  decimal: 'decimal',
  money: 'decimal',
  boolean: 'boolean',
  date: 'date',
  dateTime: 'dateTime',
  createdAt: 'dateTime',
  updatedAt: 'dateTime',
  oneOf: 'choice',
  state: 'choice',
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** The list route is called as the server calls it. What a server would check of the query before it is checked here. */
function contextOf(context: TransferContext, query: Record<string, unknown>): RouteContext {
  return {
    ...context,
    params: {},
    query,
    body: undefined,
    headers: {},
    traceId: '0'.repeat(32),
    status: () => undefined,
    header: () => undefined,
  };
}

function queryOf(input: ReadInput): Record<string, unknown> {
  const unknown = Object.keys(input.query).filter(
    (key) => !ALLOWED.test(key) || (input.ids !== undefined && key.startsWith('filter[id]')),
  );
  if (unknown.length > 0) {
    throw new ValidationFailed(
      unknown.map((key) => ({ path: `query.${key}`, keyword: 'additionalProperties', message: 'is not taken here' })),
    );
  }
  return {
    ...input.query,
    ...(input.ids === undefined ? {} : { 'filter[id][in]': input.ids.join(',') }),
    ...(input.cursor === undefined ? {} : { cursor: input.cursor }),
    pageSize: input.limit,
  };
}

async function readThrough(list: RouteDef, input: ReadInput, context: TransferContext): Promise<ReadPage> {
  const answer: unknown = await list.handler(contextOf(context, queryOf(input)));
  const data: unknown = isRecord(answer) ? answer['data'] : undefined;
  const meta: unknown = isRecord(answer) ? answer['meta'] : undefined;
  const next: unknown = isRecord(meta) ? meta['nextCursor'] : undefined;
  return {
    rows: Array.isArray(data) ? data.filter(isRecord) : [],
    ...(typeof next === 'string' && next !== '' ? { nextCursor: next } : {}),
  };
}

function transferOf(schema: OrmSchema, list: RouteDef, imports: TransferDef['import']): TransferDef {
  const def = entityOfSchema(schema);
  const fields = apiFields(def).filter((field) => field.key !== 'id');
  const masked = new Set(Object.keys(def.permissions.fields ?? {}));
  const columns: TransferColumn[] = [
    { key: 'id', label: { en: 'id' }, kind: 'text' },
    ...fields.map((field) => ({
      key: field.key,
      label: { en: field.key },
      kind: KINDS[field.def.kind] ?? 'text',
      ...(field.def.values === undefined ? {} : { values: field.def.values }),
    })),
  ];
  return {
    name: def.name,
    label: Object.keys(def.label).length > 0 ? def.label : { en: def.name },
    columns,
    export: {
      permission: permissionOf(def, 'read'),
      // By the rows that the caller may read, so that a permission with a condition counts too.
      permits: async (context) => (await context.access(def.name, 'read')).allowed,
      async readable(context) {
        const { readable } = await context.access(def.name, 'read');
        if (readable === undefined) return undefined;
        const closed = new Set(fields.filter((f) => masked.has(f.name) && !readable.has(f.name)).map((f) => f.key));
        return new Set(columns.map((column) => column.key).filter((key) => !closed.has(key)));
      },
      async reach(context) {
        const { scope } = await context.access(def.name, 'read');
        return scope === undefined ? undefined : JSON.stringify(scope);
      },
      read: (input, context) => readThrough(list, input, context),
    },
    ...(imports === undefined ? {} : { import: imports }),
  };
}

/** One transfer for each entity with `api.list`, which can be imported too when it has `api.create`. */
export function entityTransfers(schemas: readonly OrmSchema[], db: Database): TransferDef[] {
  return schemas.flatMap((schema) => {
    const def = entityOfSchema(schema);
    const url = entityPath(def);
    const list = entityRoutes(schema, { db, schemas }).find((route) => route.method === 'GET' && route.url === url);
    if (list === undefined) return [];
    return [transferOf(schema, list, entityImport(def, { db, writer: entityWriter(schema, { db, schemas }) }))];
  });
}
