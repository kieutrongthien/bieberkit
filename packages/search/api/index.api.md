<!--
  BieberKit

  @file        packages/search/api/index.api.md
  @description API report of @bieberkit/search: its public surface, checked in CI and reviewed in pull requests.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @generated   pnpm api:update
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# API report: @bieberkit/search

Generated from the built declaration files by `pnpm api:update`. Do not edit by hand. A change here is a change to the public API and needs a changeset (spec section 22.3).

```ts
import { BkError } from "@bieberkit/core";
import { Database, OrmSchema } from "@bieberkit/data/orm";
import { JobDef, QueueSubscription } from "@bieberkit/queue";
import { PluginMigrationStep } from "@bieberkit/data";
export declare class SearchError extends BkError {}
export declare function searchError(code: string, status: number, message: string, fix: string): SearchError;
interface SearchRecord {
  readonly entity: string;
  readonly id: string;
}
interface SearchDocument extends SearchRecord {
  readonly tenantId?: string;
  readonly fields: Readonly<Record<string, string | null | undefined>>;
}
interface SearchQuery {
  readonly text: string;
  readonly tenantId?: string;
  readonly entities?: readonly string[];
  readonly limit?: number;
}
interface SearchHit {
  readonly entity: string;
  readonly id: string;
}
interface SearchEngine {
  readonly driver: string;
  index(document: SearchDocument): Promise<void>;
  remove(record: SearchRecord): Promise<void>;
  query(query: SearchQuery): Promise<SearchHit[]>;
}
interface DatabaseSearchOptions {
  readonly log?: (statement: string, parameters: readonly unknown[]) => void;
}
export declare function createDatabaseSearch(db: Database, options?: DatabaseSearchOptions): SearchEngine;
export declare const INDEX_JOB = "search.index";
interface SearchIndexInput {
  readonly entity: string;
  readonly id: string;
}
interface SearchIndexingOptions {
  readonly db: Database;
  readonly schemas: readonly OrmSchema[];
  readonly engine: SearchEngine;
}
interface SearchIndexing {
  readonly job: JobDef<SearchIndexInput>;
  readonly subscriptions: readonly QueueSubscription<SearchIndexInput>[];
  reindex(entity: string, options?: {
    readonly batch?: number;
  }): Promise<number>;
}
export declare function createSearchIndexing(options: SearchIndexingOptions): SearchIndexing;
export declare const SEARCH_PLUGIN = "@bieberkit/search";
export declare const TOKENS_TABLE = "bk_search_tokens";
export declare const searchMigrationSteps: readonly PluginMigrationStep[];
export declare const MAX_WORD = 64;
export declare const MAX_WORDS = 200;
export declare function tokensOf(text: string, limit?: number): string[];
declare module "@bieberkit/core" {
  interface ServiceRegistry {
    search: SearchEngine;
  }
}
export declare const packageName = "@bieberkit/search";
export type { DatabaseSearchOptions, SearchDocument, SearchEngine, SearchHit, SearchIndexInput, SearchIndexing, SearchIndexingOptions, SearchQuery, SearchRecord };
```
