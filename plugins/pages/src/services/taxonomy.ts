/**
 * BieberKit
 *
 * @file        plugins/pages/src/services/taxonomy.ts
 * @description Stores taxonomy terms and their links to publication identities.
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

import type { EntityDef } from '@bieberkit/data';
import { expectVersion, recordAudit, runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { HttpError } from '@bieberkit/http';
import { publicationOf, property, summarizePublications } from './publication.ts';
import type { PublicationSummary } from './publication.ts';

type EntityManager = Parameters<Parameters<typeof runInUnitOfWork>[1]>[0];
type EntityClass = abstract new () => Record<string, unknown>;

export interface Taxonomy {
  readonly term: EntityDef<string>;
  readonly assignment: EntityDef<string>;
}

export interface TermInput {
  readonly name?: string;
  readonly slug?: string;
  readonly publications?: readonly { readonly publicationId: string }[];
}

interface Term {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly version: number;
  readonly publications?: readonly (Omit<PublicationSummary, 'id'> & { readonly publicationId: string })[];
}

interface TaxonomyStore {
  list(page: number): Promise<{ readonly data: readonly Term[]; readonly total: number }>;
  get(id: string, seePublications: boolean): Promise<Term>;
  create(input: TermInput, seePublications: boolean): Promise<Term>;
  update(id: string, version: string, input: TermInput, seePublications: boolean): Promise<Term>;
  remove(id: string, version: string): Promise<void>;
}

const TERM_PAGE_SIZE = 50;

const classOf = (em: EntityManager, def: EntityDef<string>): EntityClass =>
  em.getMetadata().getByClassName(def.name).class;

function invalid(): never {
  throw new HttpError('TAXONOMY_INVALID', 400, 'Enter a name and slug.', 'Use a name and a lowercase URL slug.');
}

function missing(): never {
  throw new HttpError('TAXONOMY_NOT_FOUND', 404, 'The term is no longer available.', 'Reload the list of terms.');
}

function stale(): never {
  throw new HttpError(
    'DATA_VERSION_STALE',
    412,
    'The term changed since it was read.',
    'Reload the term and apply the change again.',
  );
}

function shape(row: Record<string, unknown>): Term {
  return {
    id: String(row['id']),
    name: String(row['name']),
    slug: String(row['slug']),
    version: Number(row['version']),
  };
}

async function assigned(em: EntityManager, taxonomy: Taxonomy, id: string) {
  const rows = await em.find(classOf(em, taxonomy.assignment), { term: id });
  if (rows.length === 0) return [];
  const ids = rows.map((row) => String(property(row['publication'], 'id')));
  const publications = await em.find(
    publicationOf(em),
    { id: { $in: ids } },
    { orderBy: { createdAt: 'desc', id: 'desc' } },
  );
  return (await summarizePublications(em, publications)).map(({ id: publicationId, ...summary }) => ({
    publicationId,
    ...summary,
  }));
}

async function replaceAssignments(
  em: EntityManager,
  taxonomy: Taxonomy,
  id: string,
  input: NonNullable<TermInput['publications']>,
): Promise<void> {
  const ids = input.map(({ publicationId }) => publicationId.toLowerCase());
  if (new Set(ids).size !== ids.length) {
    throw new HttpError(
      'TAXONOMY_DUPLICATE_ASSIGNMENT',
      409,
      'A publication is listed more than once.',
      'Choose each publication once.',
    );
  }
  const link = classOf(em, taxonomy.assignment);
  await em.nativeDelete(link, { term: id });
  for (const publication of ids) em.create(link, { term: id, publication });
  await em.flush();
}

export function taxonomyStore(db: Database, taxonomy: Taxonomy): TaxonomyStore {
  async function read(em: EntityManager, id: string, seePublications: boolean) {
    const row = await em.findOne(classOf(em, taxonomy.term), { id }, { refresh: true });
    if (row === null) return missing();
    return {
      ...shape(row),
      ...(seePublications ? { publications: await assigned(em, taxonomy, id) } : {}),
    };
  }

  const audit = (em: EntityManager, action: string, id: string): void =>
    recordAudit(em, { action: taxonomy.term.name + '.' + action, entity: taxonomy.term.name, recordId: id });

  return {
    list: (page: number) =>
      runInUnitOfWork(db, async (em) => {
        const [rows, total] = await em.findAndCount(
          classOf(em, taxonomy.term),
          {},
          {
            orderBy: { name: 'asc', id: 'asc' },
            offset: (page - 1) * TERM_PAGE_SIZE,
            limit: TERM_PAGE_SIZE,
          },
        );
        return { data: rows.map(shape), total };
      }),
    get: (id: string, seePublications: boolean) => runInUnitOfWork(db, (em) => read(em, id, seePublications)),
    create: (input: TermInput, seePublications: boolean) =>
      runInTransaction(db, async (em) => {
        const name = input.name?.trim();
        if (name === undefined || name === '' || input.slug === undefined) return invalid();
        const row = em.create(classOf(em, taxonomy.term), { name, slug: input.slug });
        const id = String(row['id']);
        audit(em, 'create', id);
        await em.flush();
        if (input.publications !== undefined) await replaceAssignments(em, taxonomy, id, input.publications);
        return read(em, id, seePublications);
      }),
    update: (id: string, version: string, input: TermInput, seePublications: boolean) =>
      runInTransaction(db, async (em) => {
        const term = classOf(em, taxonomy.term);
        const row = await em.findOne(term, { id });
        if (row === null) return missing();
        expectVersion(row, version);
        const name = input.name?.trim();
        if (name === '') return invalid();
        const current = Number(row['version']);
        const changed = await em.nativeUpdate(
          term,
          { id, version: current },
          {
            ...(name === undefined ? {} : { name }),
            ...(input.slug === undefined ? {} : { slug: input.slug }),
            updatedAt: new Date(),
            version: current + 1,
          },
        );
        if (changed === 0) return stale();
        if (input.publications !== undefined) await replaceAssignments(em, taxonomy, id, input.publications);
        audit(em, 'update', id);
        return read(em, id, seePublications);
      }),
    remove: (id: string, version: string) =>
      runInTransaction(db, async (em) => {
        const term = classOf(em, taxonomy.term);
        const row = await em.findOne(term, { id });
        if (row === null) missing();
        expectVersion(row, version);
        if ((await em.nativeDelete(term, { id, version: row['version'] })) === 0) stale();
        audit(em, 'delete', id);
      }),
  };
}
