<!--
  BieberKit

  @file        packages/documents/api/index.api.md
  @description API report of @bieberkit/documents: its public surface, checked in CI and reviewed in pull requests.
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

# API report: @bieberkit/documents

Generated from the built declaration files by `pnpm api:update`. Do not edit by hand. A change here is a change to the public API and needs a changeset (spec section 22.3).

```ts
import { Authorizer, Principal, RouteDef } from "@bieberkit/http";
import { Database, OrmSchema } from "@bieberkit/data/orm";
import { EntitySchema } from "@mikro-orm/core";
import { JobDef, Queue, Schedule } from "@bieberkit/queue";
import { PluginMigrationStep } from "@bieberkit/data";
import { ServiceRegistry, SettingDef, SettingReader } from "@bieberkit/core";
import { Storage } from "@bieberkit/storage";
import { a as DocumentFont, i as DocumentDef, n as RenderTask, o as defineDocument, r as TemplateHelpers, t as DocumentRenderer } from "./contract-Dpg7bTPU.js";
export declare const DEFAULT_RETENTION_HOURS = 24;
export declare const documentsRetentionHours: SettingDef<number>;
export declare const documentsSettings: readonly SettingDef[];
export declare const documentsLimits: (settings: SettingReader) => {
  readonly retentionHours: () => Promise<number>;
};
export declare const DOCUMENTS_PLUGIN = "@bieberkit/documents";
export declare const RENDER_TABLE = "bk_document_renders";
export declare const documentEntities: readonly EntitySchema[];
export declare const documentsMigrationSteps: readonly PluginMigrationStep[];
export declare const MOST_PENDING: number;
export declare const MAX_FILE_BYTES: number;
type Limit = number | (() => Promise<number>);
interface EngineOptions {
  readonly db: Database;
  readonly authorizer?: Authorizer | undefined;
  readonly definitions: ReadonlyMap<string, DocumentDef>;
  readonly gets: ReadonlyMap<string, RouteDef>;
  readonly renderer: DocumentRenderer;
  readonly services: () => ServiceRegistry;
  readonly active?: (principal: Principal) => Promise<boolean>;
  readonly retentionHours?: Limit;
}
interface PruneInput {
  readonly db: Database;
  readonly storage: Storage;
  readonly now?: Date;
}
export declare function pruneRenders(input: PruneInput): Promise<number>;
interface DocumentsOptions extends Omit<EngineOptions, "definitions" | "gets" | "renderer"> {
  readonly definitions: readonly DocumentDef[];
  readonly schemas: readonly OrmSchema[];
  readonly renderer?: DocumentRenderer | undefined;
}
interface Documents {
  readonly jobs: readonly JobDef[];
  readonly schedules: readonly Schedule[];
  subscribe(queue: Queue): void;
  readonly routes: readonly RouteDef[];
  readonly permissions: readonly string[];
}
export declare function createDocuments(options: DocumentsOptions): Documents;
export declare const DOCUMENTS_PATH = "/api/v1/documents";
export declare const LINK_MS: number;
export declare const packageName: string;
export { type DocumentDef, type DocumentFont, type DocumentRenderer, type Documents, type DocumentsOptions, type Limit, type PruneInput, type RenderTask, type TemplateHelpers, defineDocument };
```
