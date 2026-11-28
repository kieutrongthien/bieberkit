/**
 * BieberKit
 *
 * @file        packages/transfer/src/tables.ts
 * @description The table of the transfers and the steps that make it (IO-05, DATA-24).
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

import { DateTimeType, EntitySchema } from '@mikro-orm/core';
import { sql } from 'kysely';
import type { Dialect } from '@bieberkit/core';
import { uuid7 } from '@bieberkit/data';
import type { PluginMigrationStep } from '@bieberkit/data';
import { Uuid7Type, uuidType } from '@bieberkit/data/orm';

/** The name of this package in the ledger of plugin steps. */
export const TRANSFER_PLUGIN = '@bieberkit/transfer';

export const TRANSFER_TABLE = 'bk_transfers';

export const IMPORT_TABLE = 'bk_transfer_imports';
export const PROBLEM_TABLE = 'bk_transfer_problems';

export type TransferState =
  | 'uploading'
  | 'inspecting'
  | 'uploaded'
  | 'checking'
  | 'checked'
  | 'running'
  | 'exporting'
  | 'done'
  | 'failed'
  | 'cancelled';

export interface TransferRow {
  id: string;
  /** The tenant that asked, or none. It is matched by hand: this is a table of the framework and no entity of a project. */
  tenant?: string | null;
  userId: string;
  kind: string;
  definition: string;
  format: string;
  /** The language of the headers of the file, or none for English. */
  language?: string | null;
  state: string;
  /** The query of the list, and the ids that were asked for, as JSON. */
  queryText: string;
  idsText?: string | null;
  /** The keys of the columns of the file, and the rows that the caller reached when it was made, so that a link is not given to less. */
  columnKeys?: string | null;
  reach?: string | null;
  /** The principal as the job runs: no session. */
  principal: string;
  filePath?: string | null;
  rowCount?: number | null;
  errorCode?: string | null;
  createdAt: Date;
  finishedAt?: Date | null;
  expiresAt: Date;
}

const instant = (fieldName: string): { type: typeof DateTimeType; length: 3; fieldName: string } => ({
  type: DateTimeType,
  length: 3,
  fieldName,
});

export const Transfer: EntitySchema<TransferRow> = new EntitySchema<TransferRow>({
  name: 'bkTransfer',
  tableName: TRANSFER_TABLE,
  properties: {
    id: { type: Uuid7Type, primary: true, onCreate: () => uuid7() },
    tenant: { type: 'string', length: 64, nullable: true },
    userId: { type: 'string', length: 64, fieldName: 'user_id' },
    kind: { type: 'string', length: 20 },
    definition: { type: 'string', length: 200 },
    format: { type: 'string', length: 10 },
    language: { type: 'string', length: 10, nullable: true },
    state: { type: 'string', length: 20 },
    queryText: { type: 'text', fieldName: 'query_text' },
    idsText: { type: 'text', fieldName: 'ids_text', nullable: true },
    columnKeys: { type: 'text', fieldName: 'column_keys', nullable: true },
    reach: { type: 'text', nullable: true },
    principal: { type: 'text' },
    filePath: { type: 'string', length: 512, fieldName: 'file_path', nullable: true },
    rowCount: { type: 'integer', fieldName: 'row_count', nullable: true },
    errorCode: { type: 'string', length: 60, fieldName: 'error_code', nullable: true },
    createdAt: instant('created_at'),
    finishedAt: { ...instant('finished_at'), nullable: true },
    expiresAt: instant('expires_at'),
  },
});

/** What an import has besides its transfer. Its source file is `filePath` of the transfer. */
export interface TransferImportRow {
  transferId: string;
  filename: string;
  /** Where the upload link writes. The file is moved away from it when it is confirmed. */
  uploadPath: string;
  size: number;
  sha256?: string | null;
  headersText?: string | null;
  sampleText?: string | null;
  mappingText?: string | null;
  policy?: string | null;
  /** `check` or `run` while a job may work on the rows, and `stopped` after a cancel. It guards the checkpoint. */
  phase?: string | null;
  /** The rows that the dry run or the run has done, in the order of the file. */
  processed: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  failedCount: number;
  failedPath?: string | null;
  runAt?: Date | null;
}

export const TransferImportState: EntitySchema<TransferImportRow> = new EntitySchema<TransferImportRow>({
  name: 'bkTransferImport',
  tableName: IMPORT_TABLE,
  properties: {
    transferId: { type: Uuid7Type, primary: true, fieldName: 'transfer_id' },
    filename: { type: 'string', length: 255 },
    uploadPath: { type: 'string', length: 512, fieldName: 'upload_path' },
    size: { type: 'integer' },
    sha256: { type: 'string', length: 64, nullable: true },
    headersText: { type: 'text', fieldName: 'headers_text', nullable: true },
    sampleText: { type: 'text', fieldName: 'sample_text', nullable: true },
    mappingText: { type: 'text', fieldName: 'mapping_text', nullable: true },
    policy: { type: 'string', length: 10, nullable: true },
    phase: { type: 'string', length: 10, nullable: true },
    processed: { type: 'integer' },
    createdCount: { type: 'integer', fieldName: 'created_count' },
    updatedCount: { type: 'integer', fieldName: 'updated_count' },
    skippedCount: { type: 'integer', fieldName: 'skipped_count' },
    failedCount: { type: 'integer', fieldName: 'failed_count' },
    failedPath: { type: 'string', length: 512, fieldName: 'failed_path', nullable: true },
    runAt: { ...instant('run_at'), nullable: true },
  },
});

/** Why one row of an import was refused. `row` is the line that a spreadsheet shows: the header is 1. */
export interface TransferProblemRow {
  id: string;
  transferId: string;
  row: number;
  column?: string | null;
  code: string;
  message: string;
}

export const TransferProblem: EntitySchema<TransferProblemRow> = new EntitySchema<TransferProblemRow>({
  name: 'bkTransferProblem',
  tableName: PROBLEM_TABLE,
  properties: {
    id: { type: Uuid7Type, primary: true, onCreate: () => uuid7() },
    transferId: { type: Uuid7Type, fieldName: 'transfer_id' },
    row: { type: 'integer', fieldName: 'row_number' },
    column: { type: 'string', length: 200, fieldName: 'column_key', nullable: true },
    code: { type: 'string', length: 60 },
    message: { type: 'text' },
  },
});

export const transferEntities: readonly EntitySchema[] = [Transfer, TransferImportState, TransferProblem];

/** A sample of 20 rows of 200 cells may pass the 64 KB of a `text` of MySQL. */
const longText = (dialect: Dialect): ReturnType<typeof sql.raw> => sql.raw(dialect === 'mysql' ? 'longtext' : 'text');

const instantType = (dialect: Dialect): ReturnType<typeof sql.raw> =>
  sql.raw(dialect === 'postgres' ? 'timestamptz(3)' : dialect === 'mysql' ? 'datetime(3)' : 'datetime');

/** One statement a step, so that a failed run on MySQL can be repeated (DATA-24). */
const step = (id: string, up: PluginMigrationStep['up']): PluginMigrationStep => ({
  plugin: TRANSFER_PLUGIN,
  version: '0.1.0',
  id,
  kind: 'expand',
  up,
});

export const transferMigrationSteps: readonly PluginMigrationStep[] = [
  step('transfers-create', async (trx, dialect) => {
    await trx.schema
      .createTable(TRANSFER_TABLE)
      .addColumn('id', uuidType(dialect), (column) => column.notNull())
      .addColumn('tenant', 'varchar(64)')
      .addColumn('user_id', 'varchar(64)', (column) => column.notNull())
      .addColumn('kind', 'varchar(20)', (column) => column.notNull())
      .addColumn('definition', 'varchar(200)', (column) => column.notNull())
      .addColumn('format', 'varchar(10)', (column) => column.notNull())
      .addColumn('language', 'varchar(10)')
      .addColumn('state', 'varchar(20)', (column) => column.notNull())
      .addColumn('query_text', 'text', (column) => column.notNull())
      .addColumn('ids_text', 'text')
      .addColumn('column_keys', 'text')
      .addColumn('reach', 'text')
      .addColumn('principal', 'text', (column) => column.notNull())
      .addColumn('file_path', 'varchar(512)')
      .addColumn('row_count', 'integer')
      .addColumn('error_code', 'varchar(60)')
      .addColumn('created_at', instantType(dialect), (column) => column.notNull())
      .addColumn('finished_at', instantType(dialect))
      .addColumn('expires_at', instantType(dialect), (column) => column.notNull())
      .addPrimaryKeyConstraint(`${TRANSFER_TABLE}_pkey`, ['id'])
      .execute();
  }),
  step('transfers-owner-index', async (trx) => {
    await trx.schema.createIndex('bk_transfers_owner_index').on(TRANSFER_TABLE).columns(['user_id', 'id']).execute();
  }),
  step('transfers-expiry-index', async (trx) => {
    await trx.schema.createIndex('bk_transfers_expiry_index').on(TRANSFER_TABLE).columns(['expires_at']).execute();
  }),
  step('imports-create', async (trx, dialect) => {
    await trx.schema
      .createTable(IMPORT_TABLE)
      .addColumn('transfer_id', uuidType(dialect), (column) => column.notNull())
      .addColumn('filename', 'varchar(255)', (column) => column.notNull())
      .addColumn('upload_path', 'varchar(512)', (column) => column.notNull())
      .addColumn('size', 'integer', (column) => column.notNull())
      .addColumn('sha256', 'varchar(64)')
      .addColumn('headers_text', longText(dialect))
      .addColumn('sample_text', longText(dialect))
      .addColumn('mapping_text', 'text')
      .addColumn('policy', 'varchar(10)')
      .addColumn('phase', 'varchar(10)')
      .addColumn('processed', 'integer', (column) => column.notNull())
      .addColumn('created_count', 'integer', (column) => column.notNull())
      .addColumn('updated_count', 'integer', (column) => column.notNull())
      .addColumn('skipped_count', 'integer', (column) => column.notNull())
      .addColumn('failed_count', 'integer', (column) => column.notNull())
      .addColumn('failed_path', 'varchar(512)')
      .addColumn('run_at', instantType(dialect))
      .addPrimaryKeyConstraint(`${IMPORT_TABLE}_pkey`, ['transfer_id'])
      .execute();
  }),
  step('problems-create', async (trx, dialect) => {
    await trx.schema
      .createTable(PROBLEM_TABLE)
      .addColumn('id', uuidType(dialect), (column) => column.notNull())
      .addColumn('transfer_id', uuidType(dialect), (column) => column.notNull())
      .addColumn('row_number', 'integer', (column) => column.notNull())
      .addColumn('column_key', 'varchar(200)')
      .addColumn('code', 'varchar(60)', (column) => column.notNull())
      .addColumn('message', 'text', (column) => column.notNull())
      .addPrimaryKeyConstraint(`${PROBLEM_TABLE}_pkey`, ['id'])
      .execute();
  }),
  step('problems-row-index', async (trx) => {
    await trx.schema
      .createIndex('bk_transfer_problems_row_index')
      .on(PROBLEM_TABLE)
      .columns(['transfer_id', 'row_number'])
      .execute();
  }),
];
