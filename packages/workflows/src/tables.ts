/**
 * BieberKit
 *
 * @file        packages/workflows/src/tables.ts
 * @description The tables of the workflows, as migration steps: the runs and the history of their steps (WF-02).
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

import type { PluginMigrationStep } from '@bieberkit/data';

/** The name of this package in the ledger of plugin steps. */
export const WORKFLOWS_PLUGIN = '@bieberkit/workflows';

export const RUNS_TABLE = 'bk_workflow_runs';
export const STEPS_TABLE = 'bk_workflow_steps';

function step(id: string, up: PluginMigrationStep['up'], version = '0.1.0'): PluginMigrationStep {
  return { plugin: WORKFLOWS_PLUGIN, version, id, kind: 'expand', up };
}

/**
 * The runs and the history of their steps (version 0.1.0). Times are epoch milliseconds, and `tenant_id` is the empty text for a run
 * with no tenant, because a null in a key is not unique on every dialect. The input and the outputs are JSON text.
 */
export const workflowsMigrationSteps: readonly PluginMigrationStep[] = [
  step('runs-create', async (trx) => {
    await trx.schema
      .createTable(RUNS_TABLE)
      .addColumn('id', 'varchar(36)', (c) => c.primaryKey())
      .addColumn('tenant_id', 'varchar(36)', (c) => c.notNull())
      .addColumn('workflow', 'varchar(200)', (c) => c.notNull())
      .addColumn('status', 'varchar(16)', (c) => c.notNull())
      .addColumn('input', 'text', (c) => c.notNull())
      .addColumn('step_index', 'integer', (c) => c.notNull().defaultTo(0))
      .addColumn('outputs', 'text', (c) => c.notNull())
      .addColumn('attempt', 'integer', (c) => c.notNull().defaultTo(0))
      .addColumn('wake_at', 'bigint')
      .addColumn('wait_event', 'varchar(200)')
      .addColumn('error', 'text')
      .addColumn('cancelled', 'integer', (c) => c.notNull().defaultTo(0))
      .addColumn('version', 'integer', (c) => c.notNull().defaultTo(1))
      .addColumn('created_at', 'bigint', (c) => c.notNull())
      .addColumn('updated_at', 'bigint', (c) => c.notNull())
      .addColumn('finished_at', 'bigint')
      .execute();
  }),
  step('runs-indexes', async (trx) => {
    // The event that wakes a run reads the waiting runs of one tenant by the name of the event.
    await trx.schema.createIndex('bk_workflow_runs_wait').on(RUNS_TABLE).columns(['tenant_id', 'wait_event']).execute();
    // The sweep reads the runs that are due, and the admin lists the runs of a tenant by status.
    await trx.schema.createIndex('bk_workflow_runs_due').on(RUNS_TABLE).columns(['status', 'wake_at']).execute();
    await trx.schema.createIndex('bk_workflow_runs_tenant').on(RUNS_TABLE).columns(['tenant_id', 'status']).execute();
  }),
  step('steps-create', async (trx) => {
    await trx.schema
      .createTable(STEPS_TABLE)
      .addColumn('run_id', 'varchar(36)', (c) => c.notNull())
      .addColumn('seq', 'integer', (c) => c.notNull())
      .addColumn('tenant_id', 'varchar(36)', (c) => c.notNull())
      .addColumn('step', 'varchar(100)', (c) => c.notNull())
      .addColumn('phase', 'varchar(12)', (c) => c.notNull())
      .addColumn('attempt', 'integer', (c) => c.notNull())
      .addColumn('outcome', 'varchar(8)', (c) => c.notNull())
      .addColumn('error', 'text')
      .addColumn('at', 'bigint', (c) => c.notNull())
      .addPrimaryKeyConstraint('bk_workflow_steps_pkey', ['run_id', 'seq'])
      .execute();
  }),
];
