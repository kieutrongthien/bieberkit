<!--
  BieberKit

  @file        packages/transfer/api/index.api.md
  @description API report of @bieberkit/transfer: its public surface, checked in CI and reviewed in pull requests.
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

# API report: @bieberkit/transfer

Generated from the built declaration files by `pnpm api:update`. Do not edit by hand. A change here is a change to the public API and needs a changeset (spec section 22.3).

```ts
import { Authorizer, Principal, RouteContext, RouteDef } from "@bieberkit/http";
import { Database, OrmSchema } from "@bieberkit/data/orm";
import { EntitySchema } from "@mikro-orm/core";
import { JobDef, Queue, Schedule } from "@bieberkit/queue";
import { PluginMigrationStep } from "@bieberkit/data";
import { ServiceRegistry } from "@bieberkit/core";
import { Storage } from "@bieberkit/storage";
type ColumnKind = "text" | "integer" | "decimal" | "boolean" | "date" | "dateTime" | "choice";
interface TransferColumn {
  readonly key: string;
  readonly label: Readonly<Record<string, string>>;
  readonly kind: ColumnKind;
  readonly values?: readonly string[];
}
type TransferContext = Pick<RouteContext, "principal" | "tenantId" | "requestId" | "log" | "services" | "can" | "access" | "allows">;
interface ReadInput {
  readonly query: Readonly<Record<string, string>>;
  readonly ids?: readonly string[];
  readonly cursor?: string;
  readonly limit: number;
}
interface ReadPage {
  readonly rows: readonly Readonly<Record<string, unknown>>[];
  readonly nextCursor?: string;
}
interface TransferExport {
  readonly permission: string;
  permits?(context: TransferContext): Promise<boolean>;
  readable?(context: TransferContext): Promise<ReadonlySet<string> | undefined>;
  reach?(context: TransferContext): Promise<string | undefined>;
  read(input: ReadInput, context: TransferContext): Promise<ReadPage>;
}
interface TransferDef {
  readonly name: string;
  readonly label: Readonly<Record<string, string>>;
  readonly columns: readonly TransferColumn[];
  readonly export?: TransferExport;
}
export declare function defineTransfer(def: TransferDef): TransferDef;
declare module "@bieberkit/core" {
  interface ModuleContributions {
    readonly transfers?: readonly TransferDef[];
  }
}
export declare function entityTransfers(schemas: readonly OrmSchema[], db: Database): TransferDef[];
export declare const TRANSFER_PLUGIN = "@bieberkit/transfer";
export declare const TRANSFER_TABLE = "bk_transfers";
export declare const transferEntities: readonly EntitySchema[];
export declare const transferMigrationSteps: readonly PluginMigrationStep[];
export declare const DEFAULT_MAX_ROWS = 5e4;
export declare const DEFAULT_RETENTION_HOURS = 24;
interface EngineOptions {
  readonly db: Database;
  readonly authorizer?: Authorizer;
  readonly definitions: ReadonlyMap<string, TransferDef>;
  readonly services: () => ServiceRegistry;
  readonly active?: (principal: Principal) => Promise<boolean>;
  readonly maxRows?: number;
}
interface PruneInput {
  readonly db: Database;
  readonly storage: Storage;
  readonly now?: Date;
}
export declare function pruneTransfers(input: PruneInput): Promise<number>;
export declare const TRANSFERS_PATH = "/api/v1/transfers";
interface TransfersOptions extends Omit<EngineOptions, "definitions"> {
  readonly definitions: readonly TransferDef[];
  readonly retentionHours?: number;
}
interface Transfers {
  readonly jobs: readonly JobDef[];
  readonly schedules: readonly Schedule[];
  subscribe(queue: Queue): void;
  readonly routes: readonly RouteDef[];
}
export declare function createTransfers(options: TransfersOptions): Transfers;
export declare const packageName: string;
export type { ColumnKind, PruneInput, ReadInput, ReadPage, TransferColumn, TransferContext, TransferDef, TransferExport, Transfers, TransfersOptions };
```
