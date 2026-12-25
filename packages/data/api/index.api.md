<!--
  BieberKit

  @file        packages/data/api/index.api.md
  @description API report of @bieberkit/data: its public surface, checked in CI and reviewed in pull requests.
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

# API report: @bieberkit/data

Generated from the built declaration files by `pnpm api:update`. Do not edit by hand. A change here is a change to the public API and needs a changeset (spec section 22.3).

```ts
import { A as DestructiveKind, C as StepRisk, D as stepName, E as orderSteps, M as upStatementsOfMigration, N as DataError, O as validateSteps, P as dataError, S as StepKind, T as findStepRisks, b as PluginMigrationStep, j as detectDestructive, k as DestructiveFinding, t as Database, w as compareVersions, x as StepDatabase } from "./connect-CuWjAVO1.js";
import { A as FieldKind, E as Field, F as f, G as nfc, H as Compare, M as SchemaValue, N as StateOptions, O as FieldBuilders, P as TransitionDef, T as ComputedFn, U as codePointLength, W as fold, _ as Retention, a as EntityDef, b as RetentionUnit, c as FieldLike, d as StandardColumn, f as TableConstraints, g as tableConstraints, h as standardColumns, i as ConstraintDef, j as ResetEvery, k as FieldDef, l as OrmOverride, m as snake, n as AdminOptions, o as EntityOptions, p as defineEntity, r as ApiOptions, s as Feature, t as ActionDef, u as Permissions, v as RetentionAction, w as ColumnDef, y as RetentionOptions } from "./define-entity-CRPvCWiB.js";
import { a as ResolvedEntities, c as resolveExtensions, i as ExtensionRef, n as ExtensionOptions, o as ResolvedExtension, r as ExtensionPermissions, s as defineExtension, t as ExtensionDef } from "./extend-CET8C0sJ.js";
import { a as UpdateInput, i as Row, n as EntityRegistry, t as CreateInput } from "./registry-zDKa42SS.js";
interface Uuid7Options {
  readonly now?: () => number;
  readonly random?: (bytes: Uint8Array) => void;
}
export declare function isUuid(value: unknown): value is string;
export declare function uuid7ToBytes(id: string): Uint8Array;
export declare function uuid7FromBytes(bytes: Uint8Array): string;
export declare function createUuid7(options?: Uuid7Options): () => string;
export declare const uuid7: () => string;
export declare const SAFE_MAX: bigint;
export declare function assertSafeScaled(value: bigint, label: string): void;
export declare function minorUnitOf(currency: string): number;
export declare function toScaled(value: string, scale: number): bigint;
export declare function fromScaled(scaled: bigint, scale: number): string;
export declare function toMinor(amount: string, currency: string): bigint;
export declare function fromMinor(minor: bigint, currency: string): string;
export declare const MAX_PAGE_SIZE = 100;
export declare const DEFAULT_PAGE_SIZE = 25;
type CursorValue = string | number | bigint | boolean | null;
export declare const MAX_CURSOR_LENGTH = 8192;
export declare function pageSize(requested: unknown, fallback?: number): number;
export declare function encodeCursor(position: readonly CursorValue[]): string;
export declare function decodeCursor(cursor: string): readonly CursorValue[];
export declare function migrationFileName(timestamp: string, name: string | undefined, taken: (candidate: string) => boolean): string;
export declare const packageName = "@bieberkit/data";
declare module "@bieberkit/core" {
  interface ModuleContributions {
    entities?: readonly EntityDef<string>[];
    migrations?: readonly PluginMigrationStep[];
    extends?: Readonly<Record<string, ExtensionDef>>;
  }
}
declare module "@bieberkit/core" {
  interface ServiceRegistry {
    database: Database;
    entities: readonly EntityDef<string>[];
  }
}
export { type ActionDef, type AdminOptions, type ApiOptions, type ColumnDef, type Compare, type ComputedFn, type ConstraintDef, type CreateInput, type CursorValue, DataError, type DestructiveFinding, type DestructiveKind, type EntityDef, type EntityOptions, type EntityRegistry, type ExtensionDef, type ExtensionOptions, type ExtensionPermissions, type ExtensionRef, type Feature, Field, type FieldBuilders, type FieldDef, type FieldKind, type FieldLike, type OrmOverride, type Permissions, type PluginMigrationStep, type ResetEvery, type ResolvedEntities, type ResolvedExtension, type Retention, type RetentionAction, type RetentionOptions, type RetentionUnit, type Row, type SchemaValue, type StandardColumn, type StateOptions, type StepDatabase, type StepKind, type StepRisk, type TableConstraints, type TransitionDef, type UpdateInput, type Uuid7Options, codePointLength, compareVersions, dataError, defineEntity, defineExtension, detectDestructive, f, findStepRisks, fold, nfc, orderSteps, resolveExtensions, snake, standardColumns, stepName, tableConstraints, upStatementsOfMigration, validateSteps };
```
