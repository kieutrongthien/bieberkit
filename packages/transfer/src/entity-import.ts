/**
 * BieberKit
 *
 * @file        packages/transfer/src/entity-import.ts
 * @description The import of an entity: its rows are written by the writer of its routes, matched by `importKey`, with the permissions, rows and fields of the caller (IO-01, IO-03, API-13, API-17).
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

import { fold } from '@bieberkit/data';
import type { EntityDef, FieldDef } from '@bieberkit/data';
import { apiFields, toJsonSchema } from '@bieberkit/data/schema';
import type { ApiField } from '@bieberkit/data/schema';
import { runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { permissionOf, ValidationFailed } from '@bieberkit/http';
import type { EntityWriter, RouteContext } from '@bieberkit/http';
import type { ColumnKind, ImportColumn, ImportPolicy, TransferContext, TransferImport } from './contract.ts';

/** What a file cannot hold or must not set: a state moves by its actions, a number is taken by the server, a file is an upload. */
const NOT_IMPORTED: readonly FieldDef['kind'][] = ['state', 'sequence', 'hasOne', 'hasMany'];

const isImported = (field: ApiField): boolean =>
  field.writable &&
  !NOT_IMPORTED.includes(field.def.kind) &&
  field.def.admin?.widget !== 'file' &&
  field.def.admin?.widget !== 'image';

const KINDS: Readonly<Partial<Record<FieldDef['kind'], ColumnKind>>> = {
  int: 'integer',
  decimal: 'decimal',
  boolean: 'boolean',
  date: 'date',
  dateTime: 'dateTime',
  oneOf: 'choice',
};

const MONEY = /^(-?\d+(?:\.\d+)?) ([A-Z]{3})$/;

const refuse = (key: string, format: 'money' | 'json', message: string): never => {
  throw new ValidationFailed([{ path: `body.${key}`, keyword: 'format', message, params: { format } }]);
};

function jsonOf(key: string, text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return refuse(key, 'json', 'Write the value as JSON.');
  }
}

/** The body of a write: money and a record of JSON are one cell of text in a file. */
function bodyOf(
  fields: ReadonlyMap<string, ApiField>,
  row: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => {
      const kind = fields.get(key)?.def.kind;
      if (typeof value !== 'string' || kind === undefined) return [key, value];
      if (kind === 'money') {
        const found = MONEY.exec(value.trim());
        return [
          key,
          found === null ? refuse(key, 'money', 'Write money as 12.50 EUR.') : { amount: found[1], currency: found[2] },
        ];
      }
      return [key, kind === 'custom' ? jsonOf(key, value) : value];
    }),
  );
}

/** The context of a write, as a route handler gets it. Nothing of a request is in it. */
const routeContextOf = (context: TransferContext): RouteContext => ({
  ...context,
  params: {},
  query: {},
  body: undefined,
  headers: {},
  traceId: '0'.repeat(32),
  status: () => undefined,
  header: () => undefined,
});

/** An entity with `api.create` can be imported. */
export function entityImport(
  def: EntityDef<string>,
  options: { readonly db: Database; readonly writer: EntityWriter },
): TransferImport | undefined {
  if (def.api.create !== true) return undefined;
  const { db, writer } = options;
  const fields = apiFields(def).filter(isImported);
  const byKey = new Map(fields.map((field) => [field.key, field]));
  const required: unknown = toJsonSchema(def, 'create')['required'];
  const needed = new Set(Array.isArray(required) ? required.map(String) : []);
  const columns: ImportColumn[] = fields.map((field) => ({
    key: field.key,
    label: { en: field.key },
    kind: KINDS[field.def.kind] ?? 'text',
    ...(field.def.values === undefined ? {} : { values: field.def.values }),
    ...(needed.has(field.key) ? { required: true } : {}),
  }));
  const masked = new Set(Object.keys(def.permissions.fields ?? {}));
  const keyField = def.importKey === undefined ? undefined : fields.find((field) => field.name === def.importKey);

  /** What the caller may do with the rows. The answers are read before any transaction opens. */
  async function rights(context: TransferContext) {
    const create = await context.access(def.name, 'create');
    const read = await context.access(def.name, 'read');
    const update = def.api.update === true ? await context.access(def.name, 'update') : { allowed: false };
    return { create, read, update };
  }

  return {
    permission: permissionOf(def, 'create'),
    columns,
    ...(keyField === undefined ? {} : { key: keyField.key }),
    keyOf(row) {
      const value = keyField === undefined ? undefined : row[keyField.key];
      if ((typeof value !== 'string' && typeof value !== 'number') || keyField === undefined) return undefined;
      const text = String(value);
      if (keyField.def.kind === 'email') return text.toLowerCase();
      const compare = keyField.def.compare;
      return compare === undefined || compare === 'exact' ? text : fold(compare, text);
    },
    async policies(context) {
      if (!(await context.can(permissionOf(def, 'create')))) return [];
      const { create, read, update } = await rights(context);
      if (!create.allowed) return [];
      // A key that the caller may not read and write could be found by matching: then an import only creates.
      const matches =
        keyField !== undefined &&
        read.allowed &&
        (!masked.has(keyField.name) ||
          ((read.readable?.has(keyField.name) ?? true) && (create.writable?.has(keyField.name) ?? true)));
      const policies: ImportPolicy[] = [];
      if (matches) {
        policies.push('skip');
        if (def.api.update === true && update.allowed && (await context.can(permissionOf(def, 'update'))))
          policies.push('overwrite');
      }
      return [...policies, 'fail'];
    },
    async writable(context) {
      const { writable } = (await rights(context)).create;
      if (writable === undefined) return undefined;
      return new Set(
        fields.filter((field) => !masked.has(field.name) || writable.has(field.name)).map((field) => field.key),
      );
    },
    async write(row, context, within) {
      const ctx = routeContextOf(context);
      await rights(context);
      const { policy } = context;
      const body = bodyOf(byKey, row);
      const value = keyField === undefined ? undefined : body[keyField.key];
      const found =
        policy === 'fail' || keyField === undefined || value === undefined
          ? undefined
          : await runInUnitOfWork(db, (em) => writer.find(ctx, em, keyField.name, value));
      if (found !== undefined && policy === 'skip') return 'skipped';
      if (found !== undefined) {
        // Only the mapped columns change, and the key is what they were matched by (API-17).
        const { [keyField?.key ?? '']: _key, ...changes } = body;
        if (Object.keys(changes).length === 0) return 'skipped';
        const checked = await writer.prepare(ctx, 'update', changes);
        await runInTransaction(db, async (em) => {
          await writer.update(ctx, em, found.id, found.version, checked);
          await within(em, 'updated');
        });
        return 'updated';
      }
      const checked = await writer.prepare(ctx, 'create', body);
      await runInTransaction(db, async (em) => {
        await writer.create(ctx, em, checked);
        await within(em, 'created');
      });
      return 'created';
    },
  };
}
