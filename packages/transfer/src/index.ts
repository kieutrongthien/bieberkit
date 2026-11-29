/**
 * BieberKit
 *
 * @file        packages/transfer/src/index.ts
 * @description The public API of @bieberkit/transfer: declaring a kind of data, and wiring the exports of a server (ADR 0045).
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

export { defineTransfer } from './contract.ts';
export type {
  ColumnKind,
  ImportColumn,
  ImportContext,
  ImportOutcome,
  ImportPolicy,
  ImportTransaction,
  TransferImport,
  ReadInput,
  ReadPage,
  TransferColumn,
  TransferContext,
  TransferDef,
  TransferExport,
  XlsxCodec,
  XlsxLimits,
  XlsxSheet,
  XlsxValue,
} from './contract.ts';
export { entityTransfers } from './entity-transfer.ts';
export type { MessageCatalog } from './translate.ts';
export { DEFAULT_MAX_ROWS, DEFAULT_RETENTION_HOURS, pruneTransfers } from './engine.ts';
export type { Limit, PruneInput } from './engine.ts';
export {
  transferLimits,
  transferMaxFileMb,
  transferMaxRows,
  transferRetentionHours,
  transferSettings,
} from './settings.ts';
export { TRANSFERS_PATH } from './route-parts.ts';
export { DEFAULT_MAX_FILE_BYTES } from './import-file.ts';
export { IMPORT_TABLE, PROBLEM_TABLE } from './tables.ts';
export { TRANSFER_PLUGIN, TRANSFER_TABLE, transferEntities, transferMigrationSteps } from './tables.ts';
export { createTransfers } from './transfers.ts';
export type { Transfers, TransfersOptions } from './transfers.ts';

/** npm name of this package. */
export const packageName: string = '@bieberkit/transfer';
