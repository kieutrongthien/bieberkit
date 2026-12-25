/**
 * BieberKit
 *
 * @file        packages/http/src/entity-routes.ts
 * @description The REST routes that are generated from an entity: list, get, create, update and delete (spec 13.1, 7.5, API-08, API-13).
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

import { DataError, dataError } from '@bieberkit/data';
import {
  aggregate,
  emitEvent,
  entityEventName,
  entityOfSchema,
  expectVersion,
  findAllScoped,
  findScoped,
  listPage,
  recordAudit,
  runInUnitOfWork,
  softDelete,
  hasExtensions,
  splitExtensionBody,
  toApiRow,
  transition,
  toOrmData,
  writeExtensions,
} from '@bieberkit/data/orm';
import type { Database, OrmSchema } from '@bieberkit/data/orm';
import type { AccessAnswer } from './ports.ts';
import { authzDenied, closedKeys, defaultsOf, fieldForbidden, reach, snapshotOf } from './entity-access.ts';
import { MAX_BULK, MAX_BULK_INLINE } from './bulk.ts';
import type { BulkQueue } from './bulk.ts';
import { createAjv, issuesOf } from '@bieberkit/data/build';
import { apiFields, normalizeInput, toJsonSchema } from '@bieberkit/data/schema';
import type { ApiField, EntityDef, JsonSchema } from '@bieberkit/data/schema';
import * as z from 'zod/mini';
import { enforceConditions } from './conditions.ts';
import { auditPiiRead } from './entity-pii-audit.ts';
import { recordEtag } from './etag.ts';
import { nulIssues } from './nul.ts';
import { checkFiles } from './files.ts';
import { inlineLinksOf, readInline, takeInline, withInline, writeInline } from './inline.ts';
import { searchableOf, searchWhere } from './search.ts';
import { HttpError, ValidationFailed } from './problem.ts';
import type { RouteContext, RouteDef } from './route.ts';
import type { HttpServer } from './server.ts';

type Row = Record<string, unknown>;

const asRow = (value: unknown): Row =>
  typeof value === 'object' && value !== null ? Object.fromEntries(Object.entries(value)) : {};
const textOf = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);
type EntityManager = Parameters<Parameters<typeof runInUnitOfWork>[1]>[0];

async function validateCustomFields(entity: EntityDef<string>, body: Row, path: string): Promise<void> {
  for (const [key, field] of Object.entries(entity.fields)) {
    const value = body[key];
    if (field.kind !== 'custom' || value == null || field.zod === undefined) continue;
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- f.custom takes a Zod schema value
    const checked = await z.safeParseAsync(field.zod as z.core.$ZodType, value);
    if (!checked.success)
      throw new ValidationFailed(
        checked.error.issues.map((issue) => ({
          path: [path, key, ...issue.path.map(String)].join('.'),
          keyword: 'custom',
          message: issue.message,
        })),
      );
  }
}

export interface EntityRoutesContext {
  readonly db: Database;
  /** The compiled schemas of the project. A relation can be included when the schema of its target is here. */
  readonly schemas: readonly OrmSchema[];
  /** Where a bulk call of more than 100 rows goes as a job (API-14). Without it such a call is refused. */
  readonly bulk?: BulkQueue;
  /** True for the routes that a queued job runs: a bulk call is then run whatever its size, as the principal that queued it. */
  readonly background?: true;
  /** The signal of the job that runs the routes: a bulk call that is told to stop writes nothing (Q-16). */
  readonly signal?: AbortSignal;
}

/**
 * The create and update of the routes of one entity, as steps of a transaction of the caller, for what writes records without a
 * request: an import (IO-01). A route and the writer refuse the same and leave the same events and audit entries.
 */
export interface EntityWriter {
  /**
   * What the server does with a body before the handler of a create or update runs: the permission of the route, text in NFC, the
   * check against the schema, and the files that it names. Answers the body to write. Call it outside the transaction.
   */
  prepare(ctx: RouteContext, mode: 'create' | 'update', body: Readonly<Record<string, unknown>>): Promise<Row>;
  /** The record with this value of a field, within the rows that the caller may read. */
  find(
    ctx: RouteContext,
    em: EntityManager,
    field: string,
    value: unknown,
  ): Promise<{ readonly id: string; readonly version: number } | undefined>;
  /** Writes a record of a body that `prepare` answered, in the transaction of `em`, and gives its id. */
  create(ctx: RouteContext, em: EntityManager, body: Row): Promise<string>;
  /** Changes a record that the caller may change, which is at `version` still (API-13). */
  update(ctx: RouteContext, em: EntityManager, id: string, version: number, body: Row): Promise<void>;
}

const MAX_PAGE_ROWS = 10_000;
const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;
const FILTER = /^filter\[([A-Za-z][A-Za-z0-9]*)\]\[(eq|ne|in|lt|lte|gt|gte|null)\]$/;
const OPERATORS: Readonly<Record<string, string>> = {
  eq: '$eq',
  ne: '$ne',
  in: '$in',
  lt: '$lt',
  lte: '$lte',
  gt: '$gt',
  gte: '$gte',
};
const STANDARD_KEYS = ['id', 'version', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy'] as const;

/**
 * `crm.Customer` on `crm_customers`: module `crm`, resource `customers`. The prefix `bk_` of the tables of the framework and of its
 * plugins is not part of an address, so `settings.Setting` on `bk_settings` is `/api/v1/settings/settings` (DATA-28).
 */
export function pathOf(def: EntityDef<string>): string {
  const module = def.name.slice(0, def.name.indexOf('.'));
  const bare = def.table.startsWith('bk_') ? def.table.slice(3) : def.table;
  const table = bare.startsWith(`${module}_`) ? bare.slice(module.length + 1) : bare;
  return `/api/v1/${module}/${table.replaceAll('_', '-')}`;
}

export function permissionOf(def: EntityDef<string>, action: 'read' | 'create' | 'update' | 'delete'): string {
  const own = def.permissions[action];
  return own ?? entityEventName(def.name, action);
}

/** A response schema for a row: the read shape, without the `required` list, so that a row with fewer fields is valid. */
function rowSchema(def: EntityDef<string>): JsonSchema {
  const { $schema: _schema, $id: _id, required: _required, ...rest } = toJsonSchema(def, 'read');
  return rest;
}

function recordNotFound(): DataError {
  return dataError(
    'DATA_RECORD_NOT_FOUND',
    404,
    'The record does not exist.',
    'Check the id, and that the record belongs to this tenant.',
  );
}

/** The ORM properties behind a key of the API, for `select`. */
function propertiesOf(field: ApiField): string[] {
  switch (field.def.kind) {
    case 'money':
      return [`${field.name}Minor`, `${field.name}Currency`];
    case 'decimal':
      return [`${field.name}Scaled`];
    default:
      return [field.name];
  }
}

interface Reader {
  readonly keys: ReadonlySet<string>;
  readonly byKey: ReadonlyMap<string, ApiField>;
  readonly includes: ReadonlyMap<string, OrmSchema>;
}

function readerOf(def: EntityDef<string>, context: EntityRoutesContext): Reader {
  const fields = apiFields(def);
  const includes = new Map<string, OrmSchema>();
  for (const field of fields) {
    if (field.def.kind !== 'belongsTo' || field.def.target === undefined) continue;
    const target = field.def.target();
    const found = context.schemas.find((schema) => entityOfSchema(schema).name === target.name);
    if (found !== undefined) includes.set(field.name, found);
  }
  const keys = new Set<string>([
    ...STANDARD_KEYS,
    ...(def.softDelete ? ['deletedAt'] : []),
    ...fields.map((field) => field.key),
  ]);
  return { keys, byKey: new Map(fields.map((field) => [field.key, field])), includes };
}

function filterValue(kind: string, text: string, place: string): unknown {
  if (kind === 'int') {
    if (!/^-?\d+$/.test(text))
      throw new ValidationFailed([{ path: place, keyword: 'type', message: 'must be a whole number' }]);
    return Number(text);
  }
  if (kind === 'boolean') {
    if (text !== 'true' && text !== 'false') {
      throw new ValidationFailed([{ path: place, keyword: 'type', message: 'must be true or false' }]);
    }
    return text === 'true';
  }
  return text;
}

/** `filter[tier][in]=a,b` and the rest of the filters of a query, as the `where` of the data layer. */
function whereOf(query: Row, reader: Reader): Row {
  const where: Row = {};
  for (const [name, raw] of Object.entries(query)) {
    const match = FILTER.exec(name);
    if (match === null) continue;
    const [, key = '', operator = ''] = match;
    const place = `query.${name}`;
    const field = reader.byKey.get(key);
    const standard = (STANDARD_KEYS as readonly string[]).includes(key);
    if (field === undefined && !standard) {
      throw new ValidationFailed([{ path: place, keyword: 'field', message: `${key} is not a field of this entity` }]);
    }
    const property = field === undefined ? key : field.name;
    const kind = field?.def.kind ?? (key === 'version' ? 'int' : 'text');
    const text = String(raw);
    const condition: Row = { ...asRow(where[property]) };
    if (operator === 'null') {
      if (text !== 'true' && text !== 'false') {
        throw new ValidationFailed([{ path: place, keyword: 'type', message: 'must be true or false' }]);
      }
      condition[text === 'true' ? '$eq' : '$ne'] = null;
    } else if (operator === 'in') {
      condition['$in'] = text.split(',').map((item) => filterValue(kind, item, place));
    } else {
      condition[OPERATORS[operator] ?? '$eq'] = filterValue(kind, text, place);
    }
    where[property] = condition;
  }
  return where;
}

function sortOf(text: string | undefined, reader: Reader): { field: string; direction: 'asc' | 'desc' }[] | undefined {
  if (text === undefined || text === '') return undefined;
  return text.split(',').map((part) => {
    const direction = part.startsWith('-') ? 'desc' : 'asc';
    const key = part.replace(/^-/, '');
    return { field: reader.byKey.get(key)?.name ?? key, direction };
  });
}

function namesOf(text: string | undefined): string[] {
  return text === undefined || text === '' ? [] : text.split(',');
}

function fieldsInvalid(message: string): never {
  throw new HttpError(
    'HTTP_FIELDS_INVALID',
    400,
    message,
    'Use the names of the fields and the relations of the entity.',
  );
}

/** What the caller may see of one relation that it asked to include. */
interface Reached {
  readonly name: string;
  readonly schema: OrmSchema;
  readonly access: AccessAnswer;
  /** The keys of the masked fields of the target that the caller may not read. */
  readonly closed: readonly string[];
}

/**
 * What the caller may read of each relation that it asked for. A relation to an entity that it may not read refuses the request, as
 * a direct read of that entity would be refused: also when there is no row to include.
 */
async function reachedBy(ctx: RouteContext, reader: Reader, include: readonly string[]): Promise<Reached[]> {
  const out: Reached[] = [];
  for (const name of include) {
    const schema = reader.includes.get(name);
    if (schema === undefined) continue;
    const target = entityOfSchema(schema);
    const access = await reach(ctx, target.name, permissionOf(target, 'read'), 'read');
    if (!access.allowed) throw authzDenied(target.name, 'read', access.reason);
    out.push({ name, schema, access, closed: closedKeys(target, access.readable) });
  }
  return out;
}

const relatedOf = (row: Row, name: string): Row | null => {
  const related: unknown = row[name];
  return typeof related !== 'object' || related === null ? null : Object.fromEntries(Object.entries(related));
};

/**
 * What each relation of these rows gives: nothing for a row outside the rows that the caller may read, and a row without the fields
 * that it may not read. One query for each relation that has a scope, for the whole page.
 */
async function includedOf(
  em: EntityManager,
  rows: readonly Row[],
  reached: readonly Reached[],
): Promise<(row: Row) => Row> {
  const allowed = new Map<string, ReadonlySet<string>>();
  for (const { name, schema, access } of reached) {
    if (access.scope === undefined) continue;
    const ids = [...new Set(rows.flatMap((row) => textOf(relatedOf(row, name)?.['id']) ?? []))];
    const found = await findAllScoped(em, schema, ids, access.scope);
    allowed.set(name, new Set(found.map((row) => String(row['id']))));
  }
  return (row) =>
    Object.fromEntries(
      reached.map(({ name, schema, closed }) => {
        const related = relatedOf(row, name);
        const visible = allowed.get(name)?.has(String(related?.['id'])) ?? true;
        if (related === null || !visible) return [name, null];
        const shown = toApiRow(schema, related);
        for (const key of closed) delete shown[key];
        return [name, shown];
      }),
    );
}

/** One row of a page, in the shape of the API, with the fields that were asked for. */
function shapeRow(schema: OrmSchema, row: Row, fields: readonly string[]): Row {
  const api = toApiRow(schema, row);
  const out: Row = fields.length === 0 ? api : { id: api['id'], version: api['version'] };
  for (const key of fields) out[key] = api[key];
  return out;
}

async function readOne(em: EntityManager, schema: OrmSchema, id: string, options: Row): Promise<Row> {
  const page = await listPage(em, schema, { ...options, where: { id }, limit: 1 });
  const row = page.rows[0];
  if (row === undefined) throw recordNotFound();
  return row;
}

/**
 * A record in the shape of the API after a write. With extensions it is read again, so that the fields of the extension tables are
 * in it (ADR 0033); without them the row that was written is the answer.
 */
async function writtenRow(em: EntityManager, schema: OrmSchema, written: Row): Promise<Row> {
  if (!hasExtensions(schema)) return toApiRow(schema, written);
  return toApiRow(schema, await readOne(em, schema, String(written['id']), {}));
}

/** The body of a write, split into what the entity stores and what its extensions store, each as ORM data (ADR 0033). */
function splitWrite(schema: OrmSchema, body: Row, mode: 'create' | 'update') {
  const { base, writes } = splitExtensionBody(schema, body);
  const own = toOrmData(schema, base, mode);
  const extensions = writes.map((write) => ({ schema: write.schema, data: toOrmData(write.schema, write.body, mode) }));
  const all: Row = { ...own };
  for (const extension of extensions) Object.assign(all, extension.data);
  return { own, extensions, all };
}

function ifMatchOf(ctx: RouteContext): string {
  const header = ctx.headers['if-match'];
  const value = Array.isArray(header) ? header[0] : header;
  if (value === undefined || value.trim() === '') {
    throw new HttpError(
      'HTTP_PRECONDITION_REQUIRED',
      428,
      'An update or a delete needs If-Match.',
      'Send If-Match with the ETag or the version that you read (API-13).',
    );
  }
  return value;
}

const idParams: JsonSchema = {
  type: 'object',
  properties: { id: { type: 'string', format: 'uuid' } },
  required: ['id'],
  additionalProperties: false,
};

function listQuery(reader: Reader, withPaging: boolean, searchable = false): JsonSchema {
  const properties: Record<string, JsonSchema> = {
    include: { type: 'string' },
    fields: { type: 'string' },
    locale: { type: 'string' },
  };
  if (withPaging) {
    Object.assign(properties, {
      pageSize: { type: 'integer', minimum: 1 },
      page: { type: 'integer', minimum: 1 },
      cursor: { type: 'string' },
      sort: { type: 'string', pattern: '^-?[A-Za-z][A-Za-z0-9]*(,-?[A-Za-z][A-Za-z0-9]*)*$' },
      withTotal: { type: 'boolean' },
    });
    // The search is there only for an entity that has a field to search (UI-11).
    if (searchable) Object.assign(properties, { q: { type: 'string', maxLength: 100 } });
  }
  return {
    type: 'object',
    properties,
    ...(withPaging
      ? {
          patternProperties: {
            '^filter\\[[A-Za-z][A-Za-z0-9]*\\]\\[(eq|ne|in|lt|lte|gt|gte|null)\\]$': { type: 'string' },
          },
        }
      : {}),
    additionalProperties: false,
  };
}

/** The routes of one entity, for the operations that its `api` turns on. */
export function entityRoutes(schema: OrmSchema, context: EntityRoutesContext): RouteDef[] {
  return buildEntity(schema, context).routes;
}

/** The writer of one entity, whatever routes its `api` has. */
export function entityWriter(schema: OrmSchema, context: EntityRoutesContext): EntityWriter {
  return buildEntity(schema, context).writer;
}

function buildEntity(schema: OrmSchema, context: EntityRoutesContext): { routes: RouteDef[]; writer: EntityWriter } {
  const def = entityOfSchema(schema);
  const reader = readerOf(def, context);
  const base = pathOf(def);
  const { db } = context;
  // The lines that are edited with the record (MOD-09).
  const links = inlineLinksOf(def, context.schemas, permissionOf);
  const rowShape = withInline(rowSchema(def), links, 'read');
  const withIncludes: JsonSchema = {
    ...rowShape,
    properties: {
      ...asRow(rowShape['properties']),
      ...Object.fromEntries(
        [...reader.includes].map(([name, target]) => [
          name,
          { anyOf: [rowSchema(entityOfSchema(target)), { type: 'null' }] },
        ]),
      ),
    },
  };
  const single: JsonSchema = { type: 'object', properties: { data: withIncludes }, required: ['data'] };
  const meta: JsonSchema = {
    type: 'object',
    properties: {
      pageSize: { type: 'integer' },
      page: { type: 'integer' },
      nextCursor: { type: ['string', 'null'] },
      total: { type: 'integer' },
    },
    required: ['pageSize'],
  };
  const many: JsonSchema = {
    type: 'object',
    properties: { data: { type: 'array', items: withIncludes }, meta },
    required: ['data', 'meta'],
  };
  const event = (verb: string): string => entityEventName(def.name, verb);

  const masked = Object.keys(def.permissions.fields ?? {});
  const keyOfName = new Map([...reader.byKey.values()].map((field) => [field.name, field.key]));
  const keyOf = (name: string): string => keyOfName.get(name) ?? name;
  const nameOfKey = (key: string): string => reader.byKey.get(key)?.name ?? key;
  /** The access of the caller, or the refusal. A route that is reached has passed its permission, so this decides the rows and the fields. */
  const need = async (ctx: RouteContext, action: string): Promise<AccessAnswer> => {
    const answer = await ctx.access(def.name, action);
    if (!answer.allowed) throw authzDenied(def.name, action, answer.reason);
    return answer;
  };
  /** The masked fields (by name) that the set does not have. `undefined` means every field. */
  const closedOf = (open: ReadonlySet<string> | undefined): Set<string> =>
    new Set(open === undefined ? [] : masked.filter((name) => !open.has(name)));
  const refuseNames = (closed: ReadonlySet<string>, names: readonly string[], action: string): void => {
    const forbidden = names.filter((name) => closed.has(name));
    if (forbidden.length > 0) throw fieldForbidden(def.name, action, forbidden.map(keyOf));
  };
  const strip = (closed: ReadonlySet<string>, row: Row): Row => {
    for (const name of closed) delete row[keyOf(name)];
    return row;
  };
  /** The answer of a write: what the caller may read, and nothing but `id` and `version` for a caller who may not read. */
  const respond = async (ctx: RouteContext, row: Row): Promise<Row> => {
    const read = await ctx.access(def.name, 'read');
    if (!read.allowed) return { id: row['id'], version: row['version'] };
    return strip(closedOf(read.readable), row);
  };
  /**
   * A stale write is 412 with the row as it is now, so that the client can show what changed (API-13). It is a read of the row: the
   * caller gets the fields that they may read, and only `id` and `version` of a row that they may change and not read (AUTHZ-03).
   */
  const withCurrent = async <T>(ctx: RouteContext, id: string, run: () => Promise<T>): Promise<T> => {
    try {
      return await run();
    } catch (error) {
      if (!(error instanceof DataError) || error.code !== 'DATA_VERSION_STALE') throw error;
      const read = await ctx.access(def.name, 'read');
      const current = await runInUnitOfWork(db, async (em): Promise<Row | null> => {
        const rowIn = async (scope: AccessAnswer['scope']): Promise<Row | undefined> =>
          (await listPage(em, schema, { where: { id }, ...(scope === undefined ? {} : { scope }), limit: 1 })).rows[0];
        const seen = read.allowed ? await rowIn(read.scope) : undefined;
        if (seen !== undefined) {
          const data = strip(closedOf(read.readable), toApiRow(schema, seen));
          await auditPiiRead(db, def, [data]);
          return data;
        }
        const row = await rowIn(undefined);
        return row === undefined ? null : { id: row['id'], version: row['version'] };
      });
      throw new HttpError(error.code, 412, error.safeMessage, error.fix, {}, error, { current });
    }
  };
  /** The lines of a record that a write answers: none to a caller who may not read the record itself. */
  const answeredLines = async (ctx: RouteContext, em: EntityManager, id: string): Promise<Row> =>
    (await ctx.access(def.name, 'read')).allowed ? readInline(em, links, id, ctx) : {};
  /** The write that the body asks for, checked against the fields that the caller may write. */
  const checkWritable = (access: AccessAnswer, body: Row, action: string): void =>
    refuseNames(closedOf(access.writable), Object.keys(body).map(nameOfKey), action);

  /** The part of a request that decides which fields and relations come back. */
  const shape = (query: Row): { fields: string[]; include: string[]; select: string[] | undefined } => {
    const fields = namesOf(textOf(query['fields']));
    const include = namesOf(textOf(query['include']));
    for (const key of fields) {
      if (!reader.keys.has(key) || key === 'id' || key === 'version')
        fieldsInvalid(`"${key}" is not a field that can be listed.`);
    }
    for (const name of include)
      if (!reader.includes.has(name)) fieldsInvalid(`"${name}" is not a relation that can be included.`);
    let select: string[] | undefined;
    if (fields.length > 0) {
      const props = new Set<string>(['version']);
      for (const key of fields) {
        const field = reader.byKey.get(key);
        if (field === undefined) props.add(key);
        else if (field.def.computed !== undefined && !field.def.computed.stored) {
          select = undefined;
          return { fields, include, select };
        } else for (const prop of propertiesOf(field)) props.add(prop);
      }
      for (const name of include) props.add(name);
      select = [...props];
    }
    return { fields, include, select };
  };

  // The write of a create and of an update, in the unit of work or the transaction of `em`.
  const createIn = async (ctx: RouteContext, em: EntityManager, input: Row) => {
    const write = await need(ctx, 'create');
    const { rest: sent, lines } = takeInline(links, input);
    checkWritable(write, sent, 'create');
    // A field that its condition hides is not part of the write, and one that its condition requires must have a value (UI-11).
    const body = enforceConditions(def, defaultsOf(def), sent);
    const split = splitWrite(schema, body, 'create');
    if (!(await ctx.allows(def.name, 'create', { ...defaultsOf(def), ...split.all })))
      throw authzDenied(def.name, 'create', 'no-permission');
    const created = em.create(schema, split.own);
    await writeExtensions(em, created, split.extensions);
    for (const [link, items] of lines) await writeInline(em, link, created, items, 'create', ctx);
    const id = String(created['id']);
    emitEvent(em, { name: event('created'), payload: { id }, record: { entity: def.name, id, version: 1 } });
    recordAudit(em, { action: `${def.name}.create`, entity: def.name, recordId: id });
    await em.flush();
    return created;
  };

  const updateIn = async (ctx: RouteContext, em: EntityManager, id: string, expected: string | number, input: Row) => {
    const write = await need(ctx, 'update');
    const { rest: sent, lines } = takeInline(links, input);
    checkWritable(write, sent, 'update');
    const found = await findScoped(em, schema, id, write.scope);
    if (found === null) throw recordNotFound();
    expectVersion(found, expected);
    const body = enforceConditions(def, snapshotOf(def, found), sent);
    const split = splitWrite(schema, body, 'update');
    // The new state must be one that the caller may write: a row cannot be moved out of the rows that the caller owns.
    if (!(await ctx.allows(def.name, 'update', { ...snapshotOf(def, found), ...split.all })))
      throw authzDenied(def.name, 'update', 'no-permission');
    // A change of the extension fields only still changes the record, so its version moves (API-13).
    // A change of the lines is a change of the record too: its version moves, so that a stale editor is told and the ETag is new.
    em.assign(
      found,
      Object.keys(split.own).length === 0 || lines.size > 0 ? { ...split.own, updatedAt: new Date() } : split.own,
    );
    await writeExtensions(em, found, split.extensions);
    for (const [link, items] of lines) await writeInline(em, link, found, items, 'update', ctx);
    const next = (typeof found['version'] === 'number' ? found['version'] : 0) + 1;
    const fields = [...Object.keys(body), ...[...lines.keys()].map((link) => link.name)];
    emitEvent(em, {
      name: event('updated'),
      payload: { id, fields },
      record: { entity: def.name, id, version: next },
    });
    recordAudit(em, { action: `${def.name}.update`, entity: def.name, recordId: id, data: { fields } });
    await em.flush();
    return found;
  };

  const ajv = createAjv();
  const checks = new Map<string, ReturnType<typeof ajv.compile>>();
  /** The check of a body, as the server makes it of the body of the create and the update route (stage 7). */
  const checkBody = (mode: 'create' | 'update', body: unknown): void => {
    let check = checks.get(mode);
    if (check === undefined) {
      check = ajv.compile(withInline(toJsonSchema(def, mode), links, 'write'));
      checks.set(mode, check);
    }
    if (check(body)) {
      const nul = nulIssues(body, 'body');
      if (nul.length > 0) throw new ValidationFailed(nul);
      return;
    }
    throw new ValidationFailed(
      issuesOf(check.errors).map((issue) => ({
        ...issue,
        path: issue.path === '' ? 'body' : `body.${issue.path}`,
      })),
    );
  };

  const checkWriteFields = async (ctx: RouteContext, body: Row): Promise<void> => {
    await validateCustomFields(def, body, 'body');
    for (const link of links) {
      const given = body[link.name];
      if (Array.isArray(given)) {
        for (const [index, line] of given.entries()) {
          await validateCustomFields(link.child, asRow(line), `body.${link.name}.${String(index)}`);
        }
      }
    }
    await checkFiles(def, ctx, body);
  };

  const writer: EntityWriter = {
    async prepare(ctx, mode, input) {
      const permission = permissionOf(def, mode);
      if (!(await ctx.can(permission))) {
        throw new HttpError('HTTP_FORBIDDEN', 403, 'You may not do this.', `The permission ${permission} is needed.`);
      }
      const body = asRow(normalizeInput(input));
      checkBody(mode, body);
      await checkWriteFields(ctx, body);
      return body;
    },
    async find(ctx, em, field, value) {
      const read = await need(ctx, 'read');
      refuseNames(closedOf(read.readable), [field], 'read');
      const page = await listPage(em, schema, {
        where: { [field]: value },
        ...(read.scope === undefined ? {} : { scope: read.scope }),
        limit: 1,
      });
      const row = page.rows[0];
      return row === undefined ? undefined : { id: String(row['id']), version: Number(row['version']) };
    },
    async create(ctx, em, body) {
      return String((await createIn(ctx, em, body))['id']);
    },
    async update(ctx, em, id, version, body) {
      await updateIn(ctx, em, id, version, body);
    },
  };

  const routes: RouteDef[] = [];

  if (def.api.list === true) {
    routes.push({
      method: 'GET',
      url: base,
      permission: permissionOf(def, 'read'),
      schema: { query: listQuery(reader, true, searchableOf(def).length > 0), response: { 200: many } },
      handler: (ctx) =>
        runInUnitOfWork(db, async (em) => {
          const query = ctx.query;
          const size = Math.min(Number(query['pageSize'] ?? DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);
          const page = query['page'] === undefined ? undefined : Number(query['page']);
          const cursor = textOf(query['cursor']);
          if (page !== undefined && cursor !== undefined) {
            throw new ValidationFailed([
              { path: 'query.page', keyword: 'conflict', message: 'cannot be used together with cursor' },
            ]);
          }
          if (page !== undefined && page * size > MAX_PAGE_ROWS) {
            throw new HttpError(
              'HTTP_PAGE_TOO_DEEP',
              400,
              `Page ${page} is deeper than ${MAX_PAGE_ROWS} rows.`,
              'Use cursor to go deeper than 10 000 rows.',
            );
          }
          const { fields, include, select } = shape(query);
          const sort = sortOf(textOf(query['sort']), reader);
          const read = await need(ctx, 'read');
          const reached = await reachedBy(ctx, reader, include);
          const closed = closedOf(read.readable);
          const filtered = whereOf(query, reader);
          const search = searchWhere(def, textOf(query['q']));
          // A person who may not read a field may not search it either.
          refuseNames(
            closed,
            [
              ...fields.map(nameOfKey),
              ...Object.keys(filtered),
              ...(sort ?? []).map((item) => item.field),
              ...(search === undefined ? [] : searchableOf(def).map((field) => field.name)),
            ],
            'read',
          );
          const where = search === undefined ? filtered : { ...filtered, $and: [search] };
          const result = await listPage(em, schema, {
            where,
            ...(read.scope === undefined ? {} : { scope: read.scope }),
            limit: size,
            ...(sort === undefined ? {} : { sort }),
            ...(cursor === undefined ? {} : { cursor }),
            ...(page === undefined ? {} : { offset: (page - 1) * size }),
            ...(query['withTotal'] === true ? { withTotal: true } : {}),
            ...(select === undefined ? {} : { select }),
            ...(include.length === 0 ? {} : { populate: include }),
            ...(typeof query['locale'] === 'string' ? { locale: query['locale'] } : {}),
          });
          const included = await includedOf(em, result.rows, reached);
          const data = result.rows.map((item) => ({
            ...strip(closed, shapeRow(schema, item, fields)),
            ...included(item),
          }));
          await auditPiiRead(db, def, data);
          return {
            data,
            meta: {
              pageSize: result.limit,
              ...(page === undefined ? { nextCursor: result.nextCursor } : { page }),
              ...(result.total === undefined ? {} : { total: result.total }),
            },
          };
        }),
    });
  }

  // The aggregate route: counts and sums by group, for dashboards (API-15). It is only for entities that have a field declared
  // `.aggregatable()`, and it reads through the same filters as a list.
  if (def.api.list === true && Object.values(def.fields).some((field) => field.aggregatable === true)) {
    const list = '^[A-Za-z][A-Za-z0-9]*(,[A-Za-z][A-Za-z0-9]*)*$';
    const query = listQuery(reader, false);
    routes.push({
      method: 'GET',
      url: `${base}/aggregate`,
      permission: permissionOf(def, 'read'),
      schema: {
        query: {
          ...query,
          properties: {
            groupBy: { type: 'string', pattern: list },
            sum: { type: 'string', pattern: list },
            count: { type: 'boolean' },
          },
          patternProperties: {
            '^filter\\[[A-Za-z][A-Za-z0-9]*\\]\\[(eq|ne|in|lt|lte|gt|gte|null)\\]$': { type: 'string' },
          },
        },
        response: {
          200: {
            type: 'object',
            properties: {
              data: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    group: { type: 'object', additionalProperties: true },
                    count: { type: 'integer' },
                    sum: { type: 'object', additionalProperties: true },
                  },
                },
              },
              meta: {
                type: 'object',
                properties: {
                  groupBy: { type: 'array', items: { type: 'string' } },
                  sum: { type: 'array', items: { type: 'string' } },
                  count: { type: 'boolean' },
                },
              },
            },
          },
        },
      },
      handler: async (ctx) => {
        const groupKeys = namesOf(textOf(ctx.query['groupBy']));
        const sumKeys = namesOf(textOf(ctx.query['sum']));
        const where = whereOf(ctx.query, reader);
        // A field with a mask is read only by a caller who may read it, in a group, a sum and a filter as in a list (AUTHZ-03): the
        // count of a filter says what the field holds.
        for (const name of new Set([...groupKeys.map(nameOfKey), ...sumKeys.map(nameOfKey), ...Object.keys(where)])) {
          const mask = def.permissions.fields?.[name]?.read;
          if (mask !== undefined && !(await ctx.can(mask))) {
            throw new HttpError(
              'HTTP_FORBIDDEN',
              403,
              'You may not read this field.',
              `The permission ${mask} is needed.`,
            );
          }
        }
        const count = ctx.query['count'] === true ? true : ctx.query['count'] === false ? false : undefined;
        const read = await need(ctx, 'read');
        const result = await runInUnitOfWork(db, (em) =>
          aggregate(em, schema, {
            groupBy: groupKeys.map(nameOfKey),
            sum: sumKeys.map(nameOfKey),
            where,
            ...(read.scope === undefined ? {} : { scope: read.scope }),
            ...(count === undefined ? {} : { count }),
          }),
        );
        return {
          data: result.rows.map((row) => ({
            group: Object.fromEntries(Object.entries(row.group).map(([name, value]) => [keyOf(name), value])),
            ...(row.count === undefined ? {} : { count: row.count }),
            ...(row.sum === undefined
              ? {}
              : { sum: Object.fromEntries(Object.entries(row.sum).map(([name, value]) => [keyOf(name), value])) }),
          })),
          meta: { groupBy: groupKeys, sum: sumKeys, count: count ?? sumKeys.length === 0 },
        };
      },
    });
  }

  if (def.api.get === true) {
    routes.push({
      method: 'GET',
      url: `${base}/:id`,
      permission: permissionOf(def, 'read'),
      schema: { params: idParams, query: listQuery(reader, false), response: { 200: single } },
      handler: (ctx) =>
        runInUnitOfWork(db, async (em) => {
          const { fields, include, select } = shape(ctx.query);
          const read = await need(ctx, 'read');
          const reached = await reachedBy(ctx, reader, include);
          const closed = closedOf(read.readable);
          refuseNames(closed, fields.map(nameOfKey), 'read');
          const found = await readOne(em, schema, String(ctx.params['id']), {
            ...(read.scope === undefined ? {} : { scope: read.scope }),
            ...(select === undefined ? {} : { select }),
            ...(include.length === 0 ? {} : { populate: include }),
            ...(typeof ctx.query['locale'] === 'string' ? { locale: ctx.query['locale'] } : {}),
          });
          const included = await includedOf(em, [found], reached);
          const data: Row = { ...strip(closed, shapeRow(schema, found, fields)), ...included(found) };
          // The lines of the record come with it, unless the caller asked for some fields only.
          if (fields.length === 0) Object.assign(data, await readInline(em, links, String(found['id']), ctx));
          // The tag holds the version, so a client sends it back as If-Match (API-13).
          if (include.length === 0) ctx.header('etag', recordEtag(data['version'], data));
          await auditPiiRead(db, def, [data]);
          return { data };
        }),
    });
  }

  if (def.api.create === true) {
    routes.push({
      method: 'POST',
      url: base,
      permission: permissionOf(def, 'create'),
      idempotent: true,
      schema: { body: withInline(toJsonSchema(def, 'create'), links, 'write'), response: { 201: single } },
      handler: async (ctx) => {
        // The files that the body names are checked first: the media service opens a transaction of its own (UI-11).
        await checkWriteFields(ctx, asRow(ctx.body));
        return runInUnitOfWork(db, async (em) => {
          const created = await createIn(ctx, em, asRow(ctx.body));
          const id = String(created['id']);
          ctx.status(201);
          ctx.header('location', `${base}/${id}`);
          return {
            data: {
              ...(await respond(ctx, await writtenRow(em, schema, created))),
              ...(await answeredLines(ctx, em, id)),
            },
          };
        });
      },
    });
  }

  if (def.api.update === true) {
    routes.push({
      method: 'PATCH',
      url: `${base}/:id`,
      requiresIfMatch: true,
      permission: permissionOf(def, 'update'),
      schema: {
        params: idParams,
        body: withInline(toJsonSchema(def, 'update'), links, 'write'),
        response: { 200: single },
      },
      handler: async (ctx) => {
        const id = String(ctx.params['id']);
        const expected = ifMatchOf(ctx);
        await checkWriteFields(ctx, asRow(ctx.body));
        return withCurrent(ctx, id, () =>
          runInUnitOfWork(db, async (em) => {
            const found = await updateIn(ctx, em, id, expected, asRow(ctx.body));
            return {
              data: {
                ...(await respond(ctx, await writtenRow(em, schema, found))),
                ...(await answeredLines(ctx, em, id)),
              },
            };
          }),
        );
      },
    });
  }

  if (def.api.delete === true) {
    routes.push({
      method: 'DELETE',
      url: `${base}/:id`,
      requiresIfMatch: true,
      permission: permissionOf(def, 'delete'),
      schema: { params: idParams, response: { 204: { type: 'null' } } },
      handler: (ctx) => {
        const id = String(ctx.params['id']);
        const expected = ifMatchOf(ctx);
        return withCurrent(ctx, id, () =>
          runInUnitOfWork(db, async (em) => {
            const write = await need(ctx, 'delete');
            const found = await findScoped(em, schema, id, write.scope);
            if (found === null) throw recordNotFound();
            expectVersion(found, expected);
            emitEvent(em, {
              name: event('deleted'),
              payload: { id },
              record: {
                entity: def.name,
                id,
                version: (typeof found['version'] === 'number' ? found['version'] : 0) + 1,
              },
            });
            recordAudit(em, { action: `${def.name}.delete`, entity: def.name, recordId: id });
            if (def.softDelete) softDelete(em, found);
            else em.remove(found);
            await em.flush();
            ctx.status(204);
            return undefined;
          }),
        );
      },
    });
  }

  // The transitions of a state field are routes of their own (MOD-06). The body is the input of the transition, which `transition`
  // checks against the schema that the transition declares.
  const machine = Object.values(def.fields).find((field) => field.kind === 'state' && field.transitions !== undefined);
  const transitions = machine?.transitions ?? {};
  const anyApi = Object.values(def.api).some((on) => on === true);
  if (anyApi) {
    for (const [name, declared] of Object.entries(transitions)) {
      routes.push({
        method: 'POST',
        url: `${base}/:id/actions/${name}`,
        requiresIfMatch: true,
        permission: declared.permission ?? permissionOf(def, 'update'),
        schema: { params: idParams, body: {}, response: { 200: single } },
        handler: (ctx) => {
          const id = String(ctx.params['id']);
          const expected = ifMatchOf(ctx);
          const empty =
            ctx.body === undefined ||
            (typeof ctx.body === 'object' && ctx.body !== null && Object.keys(ctx.body).length === 0);
          return withCurrent(ctx, id, () =>
            runInUnitOfWork(db, async (em) => {
              const write = await need(ctx, declared.permission === undefined ? 'update' : `transition:${name}`);
              const found = await findScoped(em, schema, id, write.scope);
              if (found === null) throw recordNotFound();
              expectVersion(found, expected);
              await transition(em, schema, found, name, empty ? undefined : ctx.body);
              await em.flush();
              return { data: await respond(ctx, await writtenRow(em, schema, found)) };
            }),
          );
        },
      });
    }
  }

  // One route for the bulk operations (API-14, API-17). It needs `read`, and the handler asks for the permission of the operation.
  if (def.api.update === true || def.api.delete === true || (anyApi && Object.keys(transitions).length > 0)) {
    const { $schema: _s, $id: _i, ...patch } = toJsonSchema(def, 'update');
    const item: JsonSchema = {
      type: 'object',
      properties: { id: { type: 'string', format: 'uuid' }, version: { type: 'integer', minimum: 1 } },
      required: ['id', 'version'],
      additionalProperties: false,
    };
    const operations = [
      ...(def.api.update === true ? ['update'] : []),
      ...(def.api.delete === true ? ['delete'] : []),
      ...(Object.keys(transitions).length > 0 ? ['transition'] : []),
    ];
    routes.push({
      method: 'POST',
      url: `${base}/bulk`,
      permission: permissionOf(def, 'read'),
      // A call that is sent again with the same Idempotency-Key gets the first answer, so a job is not queued twice (§13.1).
      idempotent: true,
      schema: {
        body: {
          type: 'object',
          properties: {
            operation: { enum: operations },
            items: { type: 'array', minItems: 1, maxItems: MAX_BULK, items: item },
            data: patch,
            transition: { type: 'string' },
            input: {},
          },
          required: ['operation', 'items'],
          additionalProperties: false,
        },
        response: {
          202: {
            type: 'object',
            properties: {
              data: {
                type: 'object',
                properties: { jobId: { type: 'string' }, status: { enum: ['queued'] } },
                required: ['jobId', 'status'],
              },
            },
            required: ['data'],
          },
          200: {
            type: 'object',
            properties: {
              data: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    status: { enum: ['ok', 'conflict', 'not_found', 'invalid'] },
                    version: { type: 'integer' },
                    error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' } } },
                  },
                },
              },
              meta: {
                type: 'object',
                properties: {
                  requested: { type: 'integer' },
                  succeeded: { type: 'integer' },
                  failed: { type: 'integer' },
                },
              },
            },
          },
        },
      },
      handler: (ctx) => bulk(ctx),
    });
  }

  async function bulk(ctx: RouteContext): Promise<unknown> {
    const body = asRow(ctx.body);
    const operation = String(body['operation']);
    const requested = (Array.isArray(body['items']) ? body['items'] : []).map(asRow);
    const ids = requested.map((entry) => String(entry['id']));
    if (new Set(ids).size !== ids.length) {
      throw new ValidationFailed([
        { path: 'body.items', keyword: 'uniqueItems', message: 'must not name a record twice' },
      ]);
    }
    const name = textOf(body['transition']);
    const declared = name === undefined ? undefined : transitions[name];
    let permission: string;
    if (operation === 'update') {
      if (body['data'] === undefined)
        throw new ValidationFailed([{ path: 'body.data', keyword: 'required', message: 'an update needs data' }]);
      permission = permissionOf(def, 'update');
    } else if (operation === 'delete') {
      permission = permissionOf(def, 'delete');
    } else {
      if (declared === undefined)
        throw new ValidationFailed([
          {
            path: 'body.transition',
            keyword: 'enum',
            message: `must be one of ${Object.keys(transitions).join(', ')}`,
          },
        ]);
      permission = declared.permission ?? permissionOf(def, 'update');
    }
    if (!(await ctx.can(permission))) {
      throw new HttpError('HTTP_FORBIDDEN', 403, 'You may not do this.', `The permission ${permission} is needed.`);
    }
    const action =
      operation === 'transition' && declared?.permission !== undefined
        ? `transition:${String(name)}`
        : operation === 'delete'
          ? 'delete'
          : 'update';
    const write = await need(ctx, action);
    if (operation === 'update') {
      const data = asRow(body['data']);
      checkWritable(write, data, 'update');
      await validateCustomFields(def, data, 'body.data');
      // The request has the media service and a job does not, and the data is the same for every row, so it is asked here once.
      if (context.background !== true) await checkFiles(def, ctx, data, 'body.data');
    }
    if (requested.length > MAX_BULK_INLINE && context.background !== true) {
      if (context.bulk === undefined) {
        throw new HttpError(
          'HTTP_BULK_TOO_LARGE',
          422,
          `${requested.length} items are more than ${MAX_BULK_INLINE}.`,
          `Send up to ${MAX_BULK_INLINE} items. A larger call runs as a queued job, and this server has no queue for it.`,
        );
      }
      // The caller is told now that the call is allowed. The job asks again when it runs, as the same principal (Q-10).
      const queued = await context.bulk.enqueue({ entity: def.name, body: asRow(ctx.body), principal: ctx.principal });
      ctx.status(202);
      ctx.header('Location', queued.location);
      return { data: { jobId: queued.id, status: 'queued' } };
    }
    return runInUnitOfWork(db, async (em) => {
      const found = await findAllScoped(em, schema, ids, write.scope);
      const byId = new Map(found.map((record) => [String(record['id']), record]));
      const outcomes: { id: string; status: string; version?: number; error?: { code: string; message: string } }[] =
        [];
      const saved: { id: string; row: Row }[] = [];
      for (const entry of requested) {
        context.signal?.throwIfAborted();
        const id = String(entry['id']);
        const row = byId.get(id);
        if (row === undefined) {
          outcomes.push({ id, status: 'not_found' });
          continue;
        }
        try {
          expectVersion(row, Number(entry['version']));
        } catch (error) {
          if (!(error instanceof DataError)) throw error;
          const version = typeof row['version'] === 'number' ? row['version'] : undefined;
          outcomes.push({
            id,
            status: 'conflict',
            ...(version === undefined ? {} : { version }),
            error: { code: error.code, message: error.safeMessage },
          });
          continue;
        }
        const next = (typeof row['version'] === 'number' ? row['version'] : 0) + 1;
        try {
          if (operation === 'update') {
            let data: Row;
            try {
              data = enforceConditions(def, snapshotOf(def, row), asRow(body['data']));
            } catch (error) {
              if (!(error instanceof ValidationFailed)) throw error;
              outcomes.push({
                id,
                status: 'invalid',
                error: {
                  code: error.code,
                  message: error.errors
                    .map((issue) => `${issue.path.replace(/^body\./, '')} ${issue.message}`)
                    .join('; '),
                },
              });
              continue;
            }
            const split = splitWrite(schema, data, 'update');
            if (!(await ctx.allows(def.name, 'update', { ...snapshotOf(def, row), ...split.all }))) {
              outcomes.push({
                id,
                status: 'invalid',
                error: {
                  code: 'AUTHZ_DENIED',
                  message: 'The change moves the record out of the rows that the caller may write.',
                },
              });
              continue;
            }
            em.assign(row, Object.keys(split.own).length === 0 ? { updatedAt: new Date() } : split.own);
            await writeExtensions(em, row, split.extensions);
            emitEvent(em, {
              name: event('updated'),
              payload: { id, fields: Object.keys(data) },
              record: { entity: def.name, id, version: next },
            });
            recordAudit(em, {
              action: `${def.name}.update`,
              entity: def.name,
              recordId: id,
              data: { fields: Object.keys(data) },
            });
          } else if (operation === 'delete') {
            emitEvent(em, { name: event('deleted'), payload: { id }, record: { entity: def.name, id, version: next } });
            recordAudit(em, { action: `${def.name}.delete`, entity: def.name, recordId: id });
            if (def.softDelete) softDelete(em, row);
            else em.remove(row);
          } else {
            await transition(em, schema, row, String(name), body['input']);
          }
        } catch (error) {
          if (!(error instanceof DataError)) throw error;
          outcomes.push({ id, status: 'invalid', error: { code: error.code, message: error.safeMessage } });
          continue;
        }
        saved.push({ id, row });
        outcomes.push({ id, status: 'ok' });
      }
      context.signal?.throwIfAborted();
      await em.flush();
      for (const outcome of outcomes) {
        const row = saved.find((item) => item.id === outcome.id)?.row;
        const version = row === undefined ? undefined : row['version'];
        if (outcome.status === 'ok' && operation !== 'delete' && typeof version === 'number') outcome.version = version;
      }
      const succeeded = outcomes.filter((outcome) => outcome.status === 'ok').length;
      return { data: outcomes, meta: { requested: requested.length, succeeded, failed: requested.length - succeeded } };
    });
  }

  return { routes, writer };
}

/** Adds the routes of every entity in `schemas` to the server. */
export function registerEntityRoutes(
  server: HttpServer,
  schemas: readonly OrmSchema[],
  options: { db: Database; bulk?: BulkQueue },
): void {
  for (const schema of schemas) {
    for (const route of entityRoutes(schema, {
      db: options.db,
      schemas,
      ...(options.bulk === undefined ? {} : { bulk: options.bulk }),
    }))
      server.route(route);
  }
}
