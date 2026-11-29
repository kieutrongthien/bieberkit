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
import { Authorizer, Principal, RouteDef } from "@bieberkit/http";
import { Database, OrmSchema } from "@bieberkit/data/orm";
import { EntitySchema } from "@mikro-orm/core";
import { JobDef, Queue, Schedule } from "@bieberkit/queue";
import { PluginMigrationStep } from "@bieberkit/data";
import { ServiceRegistry, SettingDef, SettingReader } from "@bieberkit/core";
import { Storage } from "@bieberkit/storage";
import { _ as XlsxValue, a as ImportPolicy, c as ReadPage, d as TransferDef, f as TransferExport, g as XlsxSheet, h as XlsxLimits, i as ImportOutcome, l as TransferColumn, m as XlsxCodec, n as ImportColumn, o as ImportTransaction, p as TransferImport, r as ImportContext, s as ReadInput, t as ColumnKind, u as TransferContext, v as defineTransfer, y as MessageCatalog } from "./contract-Gu6uvsik.js";
export declare function entityTransfers(schemas: readonly OrmSchema[], db: Database): TransferDef[];
export declare const TRANSFER_PLUGIN = "@bieberkit/transfer";
export declare const TRANSFER_TABLE = "bk_transfers";
export declare const IMPORT_TABLE = "bk_transfer_imports";
export declare const PROBLEM_TABLE = "bk_transfer_problems";
export declare const transferEntities: readonly EntitySchema[];
export declare const transferMigrationSteps: readonly PluginMigrationStep[];
export declare const DEFAULT_MAX_ROWS = 5e4;
export declare const DEFAULT_RETENTION_HOURS = 24;
type Limit = number | (() => Promise<number>);
interface EngineOptions {
  readonly db: Database;
  readonly authorizer?: Authorizer;
  readonly definitions: ReadonlyMap<string, TransferDef>;
  readonly xlsx: XlsxCodec;
  readonly services: () => ServiceRegistry;
  readonly active?: (principal: Principal) => Promise<boolean>;
  readonly maxRows?: Limit;
  readonly maxFileBytes?: Limit;
  readonly rowsPerTurn?: number;
}
interface PruneInput {
  readonly db: Database;
  readonly storage: Storage;
  readonly now?: Date;
}
export declare function pruneTransfers(input: PruneInput): Promise<number>;
export declare const transferMaxRows: SettingDef<number>;
export declare const transferMaxFileMb: SettingDef<number>;
export declare const transferRetentionHours: SettingDef<number>;
export declare const transferSettings: readonly SettingDef[];
export declare const transferLimits: (settings: SettingReader) => {
  readonly maxRows: () => Promise<number>;
  readonly maxFileBytes: () => Promise<number>;
  readonly retentionHours: () => Promise<number>;
};
export declare const TRANSFERS_PATH = "/api/v1/transfers";
export declare const DEFAULT_MAX_FILE_BYTES: number;
interface TransfersOptions extends Omit<EngineOptions, "definitions"> {
  readonly definitions: readonly TransferDef[];
  readonly retentionHours?: Limit;
}
interface Transfers {
  readonly jobs: readonly JobDef[];
  readonly schedules: readonly Schedule[];
  subscribe(queue: Queue): void;
  readonly routes: readonly RouteDef[];
}
export declare function createTransfers(options: TransfersOptions): Transfers;
export declare const packageName: string;
export { type ColumnKind, type ImportColumn, type ImportContext, type ImportOutcome, type ImportPolicy, type ImportTransaction, type Limit, type MessageCatalog, type PruneInput, type ReadInput, type ReadPage, type TransferColumn, type TransferContext, type TransferDef, type TransferExport, type TransferImport, type Transfers, type TransfersOptions, type XlsxCodec, type XlsxLimits, type XlsxSheet, type XlsxValue, defineTransfer };
```
