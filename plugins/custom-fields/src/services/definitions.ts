/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/services/definitions.ts
 * @description The custom-fields service: the definitions of a tenant, the check of a write against them, the equality that finds records and the purge of a key (CF-02 to CF-06).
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

import { isUuid } from '@bieberkit/data';
import {
  currentTenantId,
  entityOfSchema,
  listPage,
  recordAudit,
  runAsTenant,
  runInTransaction,
  runInUnitOfWork,
  toApiRow,
} from '@bieberkit/data/orm';
import type { Database, OrmSchema } from '@bieberkit/data/orm';
import { HttpError } from '@bieberkit/http';
import type { JobDef, Queue } from '@bieberkit/queue';
import { Definition } from '../entities/definition.ts';
import { FIELD, tableOf } from './extension.ts';
import { filterValue, KEY, optionsProblem, problemsOf } from './rules.ts';
import type { Rule } from './rules.ts';
import type {
  CustomFieldsService,
  DefinitionChanges,
  DefinitionView,
  FieldType,
  NewDefinition,
  PurgeInput,
  RecordsPage,
  RecordsQuery,
} from './types.ts';

type EntityManager = Parameters<Parameters<typeof runInTransaction>[1]>[0];
type Row = Record<string, unknown>;

const classOf = (em: EntityManager, name: string): abstract new (...args: never[]) => Row =>
  em.getMetadata().getByClassName(name).class;
const read = (row: unknown, name: string): unknown => Reflect.get(Object(row), name);

/** How long a process keeps the definitions of an entity before it reads them again. A change in this process drops them at once. */
export const CACHE_MS = 30_000;
/** How many records a purge changes in one transaction. */
export const PURGE_BATCH = 200;
/** The most records that one equality may find (CF-05). */
export const WIDEST = 1000;
const NOT_KEYS: readonly string[] = [
  'id',
  'version',
  'tenantId',
  'createdAt',
  'updatedAt',
  'createdBy',
  'updatedBy',
  FIELD,
];

const unknownEntity = (): never => {
  throw new HttpError(
    'CUSTOM_FIELD_ENTITY_UNKNOWN',
    422,
    'This entity has no custom fields.',
    'Opt the entity in with customFields({ entity }) under extends in the module that declares it.',
  );
};

const notFound = (): never => {
  throw new HttpError(
    'CUSTOM_FIELD_NOT_FOUND',
    404,
    'The definition does not exist.',
    'Check the id of the definition.',
  );
};

const unsupported = (message: string): never => {
  throw new HttpError(
    'CUSTOM_FIELD_FILTER_UNSUPPORTED',
    400,
    message,
    'Filter with filter[<key>][eq]=<value>, on the key of an active definition, with a value that fits its type.',
  );
};

const iso = (value: unknown): string => (value instanceof Date ? value.toISOString() : String(value));

const labelOf = (row: unknown): Record<string, string> => {
  const parsed: unknown = JSON.parse(String(read(row, 'label')));
  return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
    ? Object.fromEntries(Object.entries(parsed).filter((pair): pair is [string, string] => typeof pair[1] === 'string'))
    : {};
};

const optionsOf = (row: unknown): string[] | null => {
  const text = read(row, 'options');
  if (typeof text !== 'string') return null;
  const parsed: unknown = JSON.parse(text);
  return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : null;
};

const archived = (row: unknown): boolean => read(row, 'archivedAt') != null;

function viewOf(row: unknown): DefinitionView {
  return {
    id: String(read(row, 'id')),
    entity: String(read(row, 'entity')),
    key: String(read(row, 'key')),
    label: labelOf(row),
    // The column holds one of the five names of the entity.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    type: String(read(row, 'type')) as FieldType,
    options: optionsOf(row),
    required: read(row, 'required') === true || read(row, 'required') === 1,
    position: Number(read(row, 'position')),
    archived: archived(row),
    version: Number(read(row, 'version')),
    createdAt: iso(read(row, 'createdAt')),
    updatedAt: iso(read(row, 'updatedAt')),
  };
}

const ruleOf = (view: DefinitionView): Rule => ({
  key: view.key,
  type: view.type,
  options: view.options,
  required: view.required,
  archived: view.archived,
});

/** The values of a record as an object, whatever the dialect gave back for the JSON column. */
function valuesOf(raw: unknown): Row | undefined {
  const value: unknown = typeof raw === 'string' ? JSON.parse(raw) : raw;
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : undefined;
}

const recordIdOf = (row: unknown): string => {
  const record = read(row, 'record');
  return typeof record === 'string' ? record : String(read(record, 'id'));
};

function staleOrMissing(row: unknown, version: number): void {
  if (row === null || row === undefined) notFound();
  if (Number(read(row, 'version')) !== version) {
    throw new HttpError(
      'DATA_VERSION_STALE',
      412,
      'The definition was changed by someone else.',
      'Read it again and send the new version in If-Match.',
    );
  }
}

async function findDefinition(em: EntityManager, id: string): Promise<object> {
  const row = isUuid(id) ? await em.findOne(classOf(em, Definition.name), { id }) : null;
  return row ?? notFound();
}

function checkOptions(type: FieldType, options: readonly string[] | undefined): void {
  const problem = optionsProblem(type, options);
  if (problem !== undefined)
    throw new HttpError('CUSTOM_FIELD_OPTIONS_INVALID', 400, problem, 'Give a select field 1 to 50 different options.');
}

export function createCustomFields(input: {
  readonly db: Database;
  readonly queue: Queue;
  readonly purgeJob: JobDef<PurgeInput>;
}): CustomFieldsService {
  const { db, queue, purgeJob } = input;
  const cache = new Map<string, { readonly at: number; readonly rules: readonly Rule[] }>();

  const schemas = (): readonly OrmSchema[] =>
    db.orm.config
      .get('entities')
      .flatMap((item) => (typeof item === 'string' || typeof item === 'function' ? [] : [item]));
  const schemaOf = (entity: string): OrmSchema | undefined =>
    schemas().find((schema) => entityOfSchema(schema).name === entity);
  /** The metadata of the table that an opt-in made. */
  const storage = (entity: string): { readonly className: string } | undefined => {
    const table = tableOf(entity);
    if (table === undefined) return undefined;
    return [...db.orm.getMetadata().getAll().values()].find((meta) => meta.tableName === table);
  };
  const optedIn = (entity: string): boolean => storage(entity) !== undefined;
  const assertOptedIn = (entity: string): { readonly className: string } => storage(entity) ?? unknownEntity();

  const viewsOf = async (entity: string): Promise<DefinitionView[]> =>
    runInUnitOfWork(db, async (em) => {
      const rows = await em.find(
        classOf(em, Definition.name),
        { entity },
        { orderBy: { position: 'asc', key: 'asc' } },
      );
      return rows.map(viewOf);
    });

  async function rulesOf(entity: string): Promise<readonly Rule[]> {
    const name = `${currentTenantId() ?? ''}:${entity}`;
    const kept = cache.get(name);
    if (kept !== undefined && Date.now() - kept.at < CACHE_MS) return kept.rules;
    const rules = (await viewsOf(entity)).map(ruleOf);
    cache.set(name, { at: Date.now(), rules });
    return rules;
  }

  function checkKey(entity: string, key: string): void {
    const own = schemaOf(entity);
    const taken = own === undefined ? [] : Object.keys(entityOfSchema(own).fields);
    if (!KEY.test(key) || NOT_KEYS.includes(key) || taken.includes(key)) {
      throw new HttpError(
        'CUSTOM_FIELD_KEY_INVALID',
        422,
        `"${key}" cannot be the key of a custom field.`,
        'Use camelCase of 1 to 40 letters and digits, starting with a lower case letter, that is not a field of the entity.',
      );
    }
  }

  async function purgeRows(request: PurgeInput, batch: number): Promise<void> {
    const found = await runInUnitOfWork(db, async (em) => {
      const row = await findDefinition(em, request.id).catch(() => undefined);
      return row === undefined ? undefined : viewOf(row);
    });
    // A purge that is asked again, or for a definition that is not archived any more, has nothing to do.
    if (found === undefined || !found.archived) return;
    const meta = storage(found.entity);
    let changed = 0;
    if (meta !== undefined) {
      let last: string | undefined;
      for (;;) {
        const page = await runInTransaction(db, async (em) => {
          const rows = await em.find(classOf(em, meta.className), last === undefined ? {} : { id: { $gt: last } }, {
            orderBy: { id: 'asc' },
            limit: batch,
          });
          for (const row of rows) {
            const values = valuesOf(read(row, FIELD));
            if (values === undefined || !(found.key in values)) continue;
            const { [found.key]: _removed, ...rest } = values;
            Reflect.set(row, FIELD, rest);
            changed++;
          }
          await em.flush();
          return {
            count: rows.length,
            last: rows.length === 0 ? undefined : String(read(rows[rows.length - 1], 'id')),
          };
        });
        if (page.count < batch || page.last === undefined) break;
        last = page.last;
      }
    }
    await runInTransaction(db, async (em) => {
      const row = await findDefinition(em, request.id);
      recordAudit(em, {
        action: 'custom-fields.purge',
        entity: found.entity,
        recordId: found.id,
        data: { entity: found.entity, key: found.key, records: changed },
      });
      em.remove(row);
      await em.flush();
    });
    cache.clear();
  }

  return {
    optedIn,

    list: async (entity, options = {}) => {
      assertOptedIn(entity);
      const all = await viewsOf(entity);
      return options.includeArchived === true ? all : all.filter((view) => !view.archived);
    },

    async create(request: NewDefinition) {
      assertOptedIn(request.entity);
      checkKey(request.entity, request.key);
      checkOptions(request.type, request.options);
      const view = await runInTransaction(db, async (em) => {
        const Class = classOf(em, Definition.name);
        if ((await em.count(Class, { entity: request.entity, key: request.key })) > 0) {
          throw new HttpError(
            'CUSTOM_FIELD_KEY_TAKEN',
            409,
            `The key "${request.key}" is used already.`,
            'Use another key, or archive and purge the old definition.',
          );
        }
        const row = em.create(Class, {
          entity: request.entity,
          key: request.key,
          label: JSON.stringify(request.label),
          type: request.type,
          options: request.options === undefined ? null : JSON.stringify(request.options),
          required: request.required ?? false,
          position: request.position ?? 0,
        });
        await em.flush();
        return viewOf(row);
      });
      cache.clear();
      return view;
    },

    async update(id: string, version: number, changes: DefinitionChanges) {
      const view = await runInTransaction(db, async (em) => {
        const row = await findDefinition(em, id);
        staleOrMissing(row, version);
        const type = viewOf(row).type;
        if (changes.options !== undefined) checkOptions(type, changes.options);
        if (changes.label !== undefined) Reflect.set(row, 'label', JSON.stringify(changes.label));
        if (changes.options !== undefined) Reflect.set(row, 'options', JSON.stringify(changes.options));
        if (changes.required !== undefined) Reflect.set(row, 'required', changes.required);
        if (changes.position !== undefined) Reflect.set(row, 'position', changes.position);
        await em.flush();
        return viewOf(row);
      });
      cache.clear();
      return view;
    },

    async archive(id: string, version: number) {
      await runInTransaction(db, async (em) => {
        const row = await findDefinition(em, id);
        staleOrMissing(row, version);
        if (!archived(row)) Reflect.set(row, 'archivedAt', new Date());
        await em.flush();
      });
      cache.clear();
    },

    async requestPurge(id: string) {
      const view = await runInUnitOfWork(db, async (em) => viewOf(await findDefinition(em, id)));
      if (!view.archived) {
        throw new HttpError(
          'CUSTOM_FIELD_NOT_ARCHIVED',
          409,
          'Only an archived definition can be purged.',
          'Archive the definition first: DELETE it.',
        );
      }
      const tenantId = currentTenantId();
      if (tenantId === undefined)
        throw new HttpError('HTTP_TENANT_REQUIRED', 400, 'A purge needs a tenant.', 'Send the tenant of the request.');
      await queue.dispatch(purgeJob, { id, tenantId }, { jobId: `custom-fields-purge-${id}` });
    },

    runPurge: (request, options = {}) =>
      runAsTenant(request.tenantId, () => purgeRows(request, options.batch ?? PURGE_BATCH)),

    async problems(entity, values) {
      return problemsOf(await rulesOf(entity), values);
    },

    async records(query: RecordsQuery, options = {}): Promise<RecordsPage> {
      const meta = assertOptedIn(query.entity);
      const schema = schemaOf(query.entity);
      if (schema === undefined) return unknownEntity();
      const rules = new Map(
        (await rulesOf(query.entity)).filter((rule) => !rule.archived).map((rule) => [rule.key, rule]),
      );
      const conditions: Row[] = [];
      for (const { key, value } of query.filters) {
        const rule = rules.get(key);
        if (rule === undefined) return unsupported(`"${key}" is not an active custom field of this entity.`);
        const fitted = filterValue(rule, value);
        if (fitted === undefined) return unsupported(`"${value}" is not a value of the ${rule.type} field "${key}".`);
        conditions.push({ [FIELD]: { [key]: fitted } });
      }
      const widest = options.widest ?? WIDEST;
      const ids = await runInUnitOfWork(db, async (em) => {
        const rows = await em.find(classOf(em, meta.className), { $and: conditions }, { limit: widest + 1 });
        return rows.map(recordIdOf);
      });
      if (ids.length > widest) {
        throw new HttpError(
          'CUSTOM_FIELD_FILTER_TOO_WIDE',
          422,
          `More than ${String(widest)} records match.`,
          'Narrow the search with more filters.',
        );
      }
      if (ids.length === 0) return { rows: [], limit: query.pageSize, nextCursor: null };
      const def = entityOfSchema(schema);
      const masked = Object.keys(def.permissions.fields ?? {}).filter(
        (name) => query.access.readable?.has(name) === false,
      );
      const page = await runInUnitOfWork(db, async (em) =>
        listPage(em, schema, {
          where: { id: { $in: ids } },
          ...(query.access.scope === undefined ? {} : { scope: query.access.scope }),
          limit: query.pageSize,
          ...(query.cursor === undefined ? {} : { cursor: query.cursor }),
        }),
      );
      const rows = page.rows.map((row) => {
        const shown = toApiRow(schema, row);
        for (const name of masked) delete shown[name];
        return shown;
      });
      return { rows, limit: page.limit, nextCursor: page.nextCursor };
    },
  };
}
