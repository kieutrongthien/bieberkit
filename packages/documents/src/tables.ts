/**
 * BieberKit
 *
 * @file        packages/documents/src/tables.ts
 * @description The table of the renders: one row for each request for a PDF, with its state, its file and when it goes (DOC-03, DOC-06, DOC-07).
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
export const DOCUMENTS_PLUGIN = '@bieberkit/documents';

export const RENDER_TABLE = 'bk_document_renders';

export type RenderState = 'rendering' | 'done' | 'failed';

export interface RenderRow {
  id: string;
  /** The tenant that asked, or none. It is matched by hand: this is a table of the framework and no entity of a project. */
  tenant?: string | null;
  userId: string;
  document: string;
  recordId: string;
  language: string;
  state: string;
  /** The principal as the job runs: no session. */
  principal: string;
  filePath?: string | null;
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

export const Render: EntitySchema<RenderRow> = new EntitySchema<RenderRow>({
  name: 'bkDocumentRender',
  tableName: RENDER_TABLE,
  properties: {
    id: { type: Uuid7Type, primary: true, onCreate: () => uuid7() },
    tenant: { type: 'string', length: 64, nullable: true },
    userId: { type: 'string', length: 64, fieldName: 'user_id' },
    document: { type: 'string', length: 200 },
    recordId: { type: 'string', length: 64, fieldName: 'record_id' },
    language: { type: 'string', length: 20 },
    state: { type: 'string', length: 20 },
    principal: { type: 'text' },
    filePath: { type: 'string', length: 512, fieldName: 'file_path', nullable: true },
    errorCode: { type: 'string', length: 60, fieldName: 'error_code', nullable: true },
    createdAt: instant('created_at'),
    finishedAt: { ...instant('finished_at'), nullable: true },
    expiresAt: instant('expires_at'),
  },
});

export const documentEntities: readonly EntitySchema[] = [Render];

const instantType = (dialect: Dialect): ReturnType<typeof sql.raw> =>
  sql.raw(dialect === 'postgres' ? 'timestamptz(3)' : dialect === 'mysql' ? 'datetime(3)' : 'datetime');

/** One statement a step, so that a failed run on MySQL can be repeated (DATA-24). */
const step = (id: string, up: PluginMigrationStep['up']): PluginMigrationStep => ({
  plugin: DOCUMENTS_PLUGIN,
  version: '0.1.0',
  id,
  kind: 'expand',
  up,
});

export const documentsMigrationSteps: readonly PluginMigrationStep[] = [
  step('renders-create', async (trx, dialect) => {
    await trx.schema
      .createTable(RENDER_TABLE)
      .addColumn('id', uuidType(dialect), (column) => column.notNull())
      .addColumn('tenant', 'varchar(64)')
      .addColumn('user_id', 'varchar(64)', (column) => column.notNull())
      .addColumn('document', 'varchar(200)', (column) => column.notNull())
      .addColumn('record_id', 'varchar(64)', (column) => column.notNull())
      .addColumn('language', 'varchar(20)', (column) => column.notNull())
      .addColumn('state', 'varchar(20)', (column) => column.notNull())
      .addColumn('principal', 'text', (column) => column.notNull())
      .addColumn('file_path', 'varchar(512)')
      .addColumn('error_code', 'varchar(60)')
      .addColumn('created_at', instantType(dialect), (column) => column.notNull())
      .addColumn('finished_at', instantType(dialect))
      .addColumn('expires_at', instantType(dialect), (column) => column.notNull())
      .addPrimaryKeyConstraint(`${RENDER_TABLE}_pkey`, ['id'])
      .execute();
  }),
  step('renders-owner-index', async (trx) => {
    await trx.schema
      .createIndex('bk_document_renders_owner_index')
      .on(RENDER_TABLE)
      .columns(['user_id', 'id'])
      .execute();
  }),
  step('renders-expiry-index', async (trx) => {
    await trx.schema.createIndex('bk_document_renders_expiry_index').on(RENDER_TABLE).columns(['expires_at']).execute();
  }),
];
