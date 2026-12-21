/**
 * BieberKit
 *
 * @file        packages/search/src/contract.ts
 * @description The search contract: what an engine indexes, removes and answers, and the error of the package (SR-01, SR-02).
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

import { BkError } from '@bieberkit/core';

/** An error of the search. Its code starts with `SEARCH_`. */
export class SearchError extends BkError {}

export function searchError(code: string, status: number, message: string, fix: string): SearchError {
  return new SearchError(message, { code, status, fix });
}

/** Which record: the entity (`crm.Person`) and its id, which name it in every tenant. */
export interface SearchRecord {
  readonly entity: string;
  readonly id: string;
}

/**
 * A record and the texts of its searchable fields, by field name. A field with no text is `null` or left out. `tenantId` is the
 * tenant of the record, and none for an entity that has no tenant: those records are read by every tenant.
 */
export interface SearchDocument extends SearchRecord {
  readonly tenantId?: string;
  readonly fields: Readonly<Record<string, string | null | undefined>>;
}

export interface SearchQuery {
  /** What a person typed. Each of its words (the first 8) is the start of a word of the record. */
  readonly text: string;
  /** Only the records of this tenant, and those of the entities that have no tenant, are read. Without it, only the latter. */
  readonly tenantId?: string;
  /** Only these entities are read: pass the ones that the person may read. An empty list finds nothing. */
  readonly entities?: readonly string[];
  /** The most hits. Defaults to 20, at most 100. */
  readonly limit?: number;
}

/** A record that matched. The data comes from the read path of the entity, which applies the permissions of the person. */
export interface SearchHit {
  readonly entity: string;
  readonly id: string;
}

/**
 * What a search engine does. The `database` driver is the default (SR-01); a dedicated engine is a plugin that gives the same
 * interface (SR-02). Indexing a record again replaces its words, and removing one that is not there does nothing.
 */
export interface SearchEngine {
  readonly driver: string;
  index(document: SearchDocument): Promise<void>;
  remove(record: SearchRecord): Promise<void>;
  /** The newest records first. A query with no word finds nothing. */
  query(query: SearchQuery): Promise<SearchHit[]>;
}
