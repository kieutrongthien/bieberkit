/**
 * BieberKit
 *
 * @file        packages/search/src/index.ts
 * @description Public entry point of @bieberkit/search.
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

import type { SearchEngine as ServiceSearch } from './contract.ts';

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    /** The search of the project: the words of the records that have a searchable field (SR-01). */
    search: ServiceSearch;
  }
}

export { createDatabaseSearch } from './drivers/database.ts';
export type { DatabaseSearchOptions } from './drivers/database.ts';
export { createSearchIndexing, INDEX_JOB } from './indexing.ts';
export type { SearchIndexing, SearchIndexingOptions, SearchIndexInput } from './indexing.ts';
export { SearchError, searchError } from './contract.ts';
export type { SearchDocument, SearchEngine, SearchHit, SearchQuery, SearchRecord } from './contract.ts';
export { SEARCH_PLUGIN, TOKENS_TABLE, searchMigrationSteps } from './tables.ts';
export { MAX_WORD, MAX_WORDS, tokensOf } from './tokens.ts';

/** npm name of this package. */
export const packageName = '@bieberkit/search';
