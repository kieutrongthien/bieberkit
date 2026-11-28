<!--
  BieberKit

  @file        packages/transfer/api/contract.api.md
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
import { RouteContext } from "@bieberkit/http";
import { recordAudit } from "@bieberkit/data/orm";
type MessageCatalog = Readonly<Record<string, Readonly<Record<string, string>>>>;
type ColumnKind = "text" | "integer" | "decimal" | "boolean" | "date" | "dateTime" | "choice";
type XlsxValue = string | number | boolean | Date | null;
interface XlsxSheet {
  readonly sheet: string;
  readonly columns: readonly {
    readonly label: string;
    readonly kind: ColumnKind;
  }[];
  readonly rows: readonly (readonly unknown[])[];
}
interface XlsxLimits {
  readonly maxFileBytes: number;
  readonly maxRows: number;
  readonly maxColumns?: number;
  readonly maxCellLength?: number;
}
interface XlsxCodec {
  write(sheet: XlsxSheet): Promise<Uint8Array>;
  read(file: Uint8Array, limits: XlsxLimits): Promise<{
    readonly rows: readonly (readonly XlsxValue[])[];
  }>;
}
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
type ImportPolicy = "skip" | "overwrite" | "fail";
type ImportOutcome = "created" | "updated" | "skipped";
interface ImportColumn extends TransferColumn {
  readonly required?: boolean;
}
interface ImportContext extends TransferContext {
  readonly policy: ImportPolicy;
}
type ImportTransaction = Parameters<typeof recordAudit>[0];
interface TransferImport {
  readonly permission: string;
  readonly columns: readonly ImportColumn[];
  readonly messages?: MessageCatalog;
  readonly key?: string;
  keyOf?(row: Readonly<Record<string, unknown>>): string | undefined;
  policies?(context: TransferContext): Promise<readonly ImportPolicy[]>;
  writable?(context: TransferContext): Promise<ReadonlySet<string> | undefined>;
  write(row: Readonly<Record<string, unknown>>, context: ImportContext, within: (em: ImportTransaction, outcome: ImportOutcome) => Promise<void>): Promise<ImportOutcome>;
}
interface TransferDef {
  readonly name: string;
  readonly label: Readonly<Record<string, string>>;
  readonly columns: readonly TransferColumn[];
  readonly export?: TransferExport;
  readonly import?: TransferImport;
}
declare function defineTransfer(def: TransferDef): TransferDef;
declare module "@bieberkit/core" {
  interface ModuleContributions {
    readonly transfers?: readonly TransferDef[];
  }
}
export { XlsxValue as _, ImportPolicy as a, ReadPage as c, TransferDef as d, TransferExport as f, XlsxSheet as g, XlsxLimits as h, ImportOutcome as i, TransferColumn as l, XlsxCodec as m, ImportColumn as n, ImportTransaction as o, TransferImport as p, ImportContext as r, ReadInput as s, ColumnKind as t, TransferContext as u, defineTransfer as v, MessageCatalog as y };
```
