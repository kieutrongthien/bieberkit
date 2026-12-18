/**
 * BieberKit
 *
 * @file        packages/search/src/indexing.ts
 * @description The job that keeps the words of a record right after a write, the subscriptions of the entities that have a searchable field, and the reindex of the rows that exist (SR-02).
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

import * as z from 'zod/mini';
import type { EntityDef, FieldDef } from '@bieberkit/data';
import { currentTenantId, entityEventName, entityOfSchema, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database, OrmSchema, OutboxMessage } from '@bieberkit/data/orm';
import { defineJob } from '@bieberkit/queue';
import type { JobDef, QueueSubscription } from '@bieberkit/queue';
import { searchError } from './contract.ts';
import type { SearchDocument, SearchEngine } from './contract.ts';

export const INDEX_JOB = 'search.index';

export interface SearchIndexInput {
  readonly entity: string;
  readonly id: string;
}

export interface SearchIndexingOptions {
  readonly db: Database;
  /** The compiled schemas of the project: the entities that have a searchable field are indexed. */
  readonly schemas: readonly OrmSchema[];
  readonly engine: SearchEngine;
}

export interface SearchIndexing {
  /** The job. Register it in `createQueue({ jobs })`. */
  readonly job: JobDef<SearchIndexInput>;
  /** The events that start the job, for `applySubscriptions` before the outbox dispatcher starts. */
  readonly subscriptions: readonly QueueSubscription<SearchIndexInput>[];
  /**
   * Indexes the rows of an entity that exist now, a page at a time, in the tenant of the caller. For the rows that were written before
   * search was on, and for a change of the searchable fields. Answers the number of rows. `SEARCH_ENTITY_UNKNOWN` for an entity that has no
   * searchable field.
   */
  reindex(entity: string, options?: { readonly batch?: number }): Promise<number>;
}

const VERBS = ['created', 'updated', 'deleted'] as const;
const DEFAULT_BATCH = 100;
/** A record that changes while it is indexed is read again, so that the last words are the ones that stay. */
const MAX_READS = 3;

interface Target {
  readonly def: EntityDef<string>;
  readonly schema: OrmSchema;
  /** The searchable fields that hold text. */
  readonly fields: readonly string[];
}

const isSearchable = (field: FieldDef): boolean =>
  field.searchable === true &&
  field.encrypted !== true &&
  (field.kind === 'string' || field.kind === 'email' || field.kind === 'text');

/** The entities of the project that have a searchable text, by name. */
function targetsOf(schemas: readonly OrmSchema[]): Map<string, Target> {
  const targets = new Map<string, Target>();
  for (const schema of schemas) {
    const def = entityOfSchema(schema);
    const fields = Object.entries(def.fields)
      .filter(([, field]) => isSearchable(field))
      .map(([name]) => name);
    if (fields.length > 0) targets.set(def.name, { def, schema, fields });
  }
  return targets;
}

/** The text of a field of a row: a text, or the texts of a localized field. Anything else is no text. */
function textOf(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (typeof value !== 'object' || value === null) return null;
  const texts = Object.values(value).filter((part): part is string => typeof part === 'string');
  return texts.length === 0 ? null : texts.join(' ');
}

function documentOf(target: Target, row: object): SearchDocument & { readonly version: number } {
  const tenant: unknown = Reflect.get(row, 'tenantId');
  const version: unknown = Reflect.get(row, 'version');
  return {
    entity: target.def.name,
    id: String(Reflect.get(row, 'id')),
    ...(typeof tenant === 'string' ? { tenantId: tenant } : {}),
    version: typeof version === 'number' ? version : 0,
    fields: Object.fromEntries(target.fields.map((name) => [name, textOf(Reflect.get(row, name))])),
  };
}

/**
 * Reads in the tenant of the job. A row of a tenant entity that was written with no tenant (a system job in a project with several)
 * is read with the filter off, which the audit log records, as it does for every use of `asSystem`.
 */
function scoped<T>(options: SearchIndexingOptions, target: Target, read: () => Promise<T>): Promise<T> {
  return target.def.tenant && currentTenantId() === undefined
    ? options.db.asSystem(`search: read ${target.def.name} written with no tenant`, read)
    : read();
}

/** The id of the record that an event is about: the record of the row of the outbox, and else the `id` of its payload. */
const idOf = (message: OutboxMessage): string => {
  const payload: unknown = message.payload;
  const fromPayload = typeof payload === 'object' && payload !== null ? Reflect.get(payload, 'id') : undefined;
  return String(message.recordId ?? fromPayload);
};

export function createSearchIndexing(options: SearchIndexingOptions): SearchIndexing {
  const targets = targetsOf(options.schemas);

  const readOne = (target: Target, id: string) =>
    scoped(options, target, () =>
      runInUnitOfWork(options.db, async (em) => {
        const row = await em.findOne(target.schema, { id });
        return row === null ? null : documentOf(target, row);
      }),
    );

  async function index(input: SearchIndexInput): Promise<void> {
    const target = targets.get(input.entity);
    // An entity that is no longer searchable, or a project that dropped it, leaves nothing to do.
    if (target === undefined) return;
    for (let read = 1; read <= MAX_READS; read += 1) {
      const before = await readOne(target, input.id);
      if (before === null) {
        await options.engine.remove({ entity: input.entity, id: input.id });
        return;
      }
      const { version, ...document } = before;
      await options.engine.index(document);
      // Two runs for one record may read at different times and write in the other order. The one that ends last looks again, so the
      // words that stay are those of the last version that it saw, and that is the last one.
      const after = await readOne(target, input.id);
      if (after?.version === version) return;
    }
  }

  const job = defineJob<SearchIndexInput>({
    name: INDEX_JOB,
    input: z.object({ entity: z.string(), id: z.string() }),
    handler: (input) => index(input),
  });

  const subscriptions = [...targets.values()].flatMap((target) =>
    VERBS.map((verb): QueueSubscription<SearchIndexInput> => ({
      event: entityEventName(target.def.name, verb),
      job,
      map: (message) => ({ entity: target.def.name, id: idOf(message) }),
    })),
  );

  async function reindex(entity: string, reindexOptions: { readonly batch?: number } = {}): Promise<number> {
    const target = targets.get(entity);
    if (target === undefined) {
      throw searchError(
        'SEARCH_ENTITY_UNKNOWN',
        404,
        `${entity} has no searchable text, so it has nothing to index.`,
        'Mark a text, an email or a string of the entity with .searchable().',
      );
    }
    const batch = Math.max(Math.trunc(reindexOptions.batch ?? DEFAULT_BATCH), 1);
    let count = 0;
    let after: string | undefined;
    for (;;) {
      const page = await scoped(options, target, () =>
        runInUnitOfWork(options.db, async (em) => {
          const rows = await em.find(target.schema, after === undefined ? {} : { id: { $gt: after } }, {
            orderBy: { id: 'asc' },
            limit: batch,
          });
          return rows.map((row) => documentOf(target, row));
        }),
      );
      for (const { version: _version, ...document } of page) await options.engine.index(document);
      count += page.length;
      const last = page.at(-1);
      if (last === undefined || page.length < batch) return count;
      after = last.id;
    }
  }

  return { job, subscriptions, reindex };
}
