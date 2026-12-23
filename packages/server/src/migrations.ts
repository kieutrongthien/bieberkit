/**
 * BieberKit
 *
 * @file        packages/server/src/migrations.ts
 * @description The migrate commands over a project: the steps of the framework and of the plugins, then the migration files of the project, under one lock, on the connection of the migrate role (DATA-08, DATA-24, DATA-25).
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

import { readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { AUTH_PLUGIN, authMigrationSteps } from '@bieberkit/auth';
import { TRANSFER_PLUGIN, transferMigrationSteps } from '@bieberkit/transfer';
import { createLogger, loadEnv } from '@bieberkit/core';
import type { CoreEnv, EnvSource, ProjectConfigInput } from '@bieberkit/core';
import type { PluginMigrationStep } from '@bieberkit/data';
import {
  compileEntities,
  createDatabase,
  DATA_PLUGIN,
  dataMigrationSteps,
  openMigrator,
  pruneAuditLog,
} from '@bieberkit/data/orm';
import type { AuditPrune, MadeMigration, Migrator, PluginRun } from '@bieberkit/data/orm';
import { QUEUE_PLUGIN, queueMigrationSteps } from '@bieberkit/queue';
import { SEARCH_PLUGIN, searchMigrationSteps } from '@bieberkit/search';
import { DOCUMENTS_PLUGIN, documentsMigrationSteps } from '@bieberkit/documents';
import { WORKFLOWS_PLUGIN, workflowsMigrationSteps } from '@bieberkit/workflows';
import { ServerError } from './errors.ts';
import { allModules, contributed, entitiesOf } from './modules.ts';
import { envOwnersOf, loadProject } from './project.ts';

/** The folder of the migration files and of the snapshots, in version control (spec section 9.3). */
export const MIGRATIONS_DIR = 'migrations';

export interface MigrationsOptions {
  /** The directory to start the search for the project from. Defaults to the working directory. */
  readonly cwd?: string;
  /** The variables to read. Without it, the real environment (core reads it, P8). */
  readonly env?: EnvSource;
  /** Names this run in the ledger of the steps. A new id is made when omitted. */
  readonly deployId?: string;
}

/** The steps of the framework, then of the plugins, and the plugins in the order that they run. Every queue driver has the steps of the queue; `_env` stays for the callers that pass it. */
export function stepsOf(
  _env: Pick<CoreEnv, 'QUEUE_DRIVER'>,
  pluginSteps: readonly PluginMigrationStep[],
  plugins: readonly string[],
): { steps: PluginMigrationStep[]; order: string[] } {
  const steps: PluginMigrationStep[] = [
    ...dataMigrationSteps,
    ...authMigrationSteps,
    ...transferMigrationSteps,
    ...searchMigrationSteps,
    ...workflowsMigrationSteps,
    ...documentsMigrationSteps,
  ];
  const order = [DATA_PLUGIN, AUTH_PLUGIN, TRANSFER_PLUGIN, SEARCH_PLUGIN, WORKFLOWS_PLUGIN, DOCUMENTS_PLUGIN];
  // Every driver needs the table of the locks: the scheduler takes the lock of a tick in the database (Q-07).
  steps.push(...queueMigrationSteps);
  order.push(QUEUE_PLUGIN);
  steps.push(...pluginSteps);
  order.push(...plugins);
  return { steps, order };
}

interface Opened {
  readonly migrator: Migrator;
  readonly project: Awaited<ReturnType<typeof loadProject>>;
  readonly steps: readonly PluginMigrationStep[];
  readonly order: readonly string[];
  readonly deployId: string | undefined;
}

async function withMigrator<T>(options: MigrationsOptions, run: (opened: Opened) => Promise<T>): Promise<T> {
  const project = await loadProject(options.cwd ?? process.cwd());
  const modules = await allModules(project);
  const { env } = loadEnv({
    ...(options.env === undefined ? {} : { source: options.env }),
    envFile: join(project.root, '.env'),
    extra: envOwnersOf(project),
  });
  const { entities, extensions } = entitiesOf(modules);
  const migrator = await openMigrator(env, {
    entities: compileEntities(entities, { extensions }),
    directory: join(project.root, MIGRATIONS_DIR),
    logger: createLogger({ level: env.LOG_LEVEL, role: 'migrate' }),
  });
  try {
    const { steps, order } = stepsOf(
      env,
      contributed<PluginMigrationStep>(modules, 'migrations'),
      project.plugins.map(({ def }) => def.name),
    );
    // One release is one deploy, however many times the migrate role runs for it: a retry must not finish what it refused (DATA-08).
    return await run({ migrator, project, steps, order, deployId: options.deployId ?? env.DEPLOY_ID });
  } finally {
    await migrator.close();
  }
}

/** The header of a file that a person will write in (section 23.7): the project, the author, the license, and the year it was made. */
export function projectHeader(
  config: Pick<ProjectConfigInput, 'name' | 'author' | 'license'>,
  file: string,
  description: string,
  year: number,
): string {
  const name = config.author.replace(/\s*<[^>]*>\s*$/, '');
  return [
    '/**',
    ` * ${config.name}`,
    ' *',
    ` * @file        ${file}`,
    ` * @description ${description}`,
    ` * @author      ${config.author}`,
    ` * @copyright   Copyright (c) ${year} ${name}`,
    ` * @license     ${config.license}`,
    ' */',
    '',
    '',
  ].join('\n');
}

/** The file is code of the project, which `bieberkit check` holds to the header like the rest (section 23.7). */
async function madeWithHeader(opened: Opened, name: string | undefined): Promise<MadeMigration | null> {
  const made = await opened.migrator.make(name);
  if (made === null) return null;
  const file = relative(opened.project.root, made.path).split('\\').join('/');
  const header = projectHeader(
    opened.project.config,
    file,
    'A migration: what the entities changed since the one before.',
    new Date().getFullYear(),
  );
  writeFileSync(made.path, `${header}${readFileSync(made.path, 'utf8')}`);
  return made;
}

/** Writes the migration for what the entities changed since the snapshot, or answers `null` when nothing changed. */
export function makeMigration(options: MigrationsOptions & { readonly name?: string }): Promise<MadeMigration | null> {
  return withMigrator(options, (opened) => madeWithHeader(opened, options.name));
}

export interface RunMigrationsOptions extends MigrationsOptions {
  /** Runs migrations that drop, rename or narrow something. Only the contract release says so (DATA-08). */
  readonly allowDestructive?: boolean;
}

export interface MigrationsRun {
  readonly steps: PluginRun;
  /** The names of the files that ran. */
  readonly migrations: readonly string[];
}

/**
 * What the migrate role does (section 7.1): the steps of the framework and of the plugins, then the files of the project, all under
 * the lock of DATA-25 and on `MIGRATE_DATABASE_URL`. A refused step stops the run before the files.
 */
export function runMigrations(options: RunMigrationsOptions = {}): Promise<MigrationsRun> {
  return withMigrator(options, (opened) => apply(opened, options));
}

async function apply(
  { migrator, steps, order, deployId }: Opened,
  options: RunMigrationsOptions,
): Promise<MigrationsRun> {
  const run = await migrator.runPluginSteps(steps, {
    pluginOrder: order,
    ...(deployId === undefined ? {} : { deployId }),
  });
  if (run.refused.length > 0) {
    throw new ServerError(
      `${run.refused.length} migration step(s) were refused:\n${run.refused.map((item) => `${item.step}: ${item.message}`).join('\n')}${run.waiting.length === 0 ? '' : `\nWaiting behind them: ${run.waiting.join(', ')}`}`,
      {
        code: 'BK_MIGRATE_REFUSED',
        fix: 'Run the contract step in the next deploy. Set DEPLOY_ID to the id of the release, so that every run of one release counts as one deploy (DATA-08).',
      },
    );
  }
  const migrations = await migrator.up(
    options.allowDestructive === undefined ? {} : { allowDestructive: options.allowDestructive },
  );
  return { steps: run, migrations };
}

export interface DevelopmentRun extends MigrationsRun {
  /** The name of the migration that this start wrote, when the project had none (ADR 0069). */
  readonly made?: string | undefined;
}

/**
 * What the role `dev` does at its start (ADR 0069): the tables are made by the migrations, as in production, and by nothing else. A
 * project with no migration gets `initial`. A project whose entities differ from the snapshot is stopped, with the command that
 * writes the migration: the entities are never turned into tables behind the back of the files.
 */
export function migrateDevelopment(options: MigrationsOptions = {}): Promise<DevelopmentRun> {
  return withMigrator(options, async (opened) => {
    let made: string | undefined;
    if (!opened.migrator.hasMigrations()) {
      made = (await madeWithHeader(opened, 'initial'))?.name;
    } else if (await opened.migrator.drifted()) {
      throw new ServerError('The entities of the project are not in the migrations: the tables would not match them.', {
        code: 'BK_DEV_MIGRATION_PENDING',
        fix: 'Run bieberkit migrate:make <name> to write the migration, read it, and start bieberkit dev again.',
      });
    }
    return { ...(await apply(opened, {})), made };
  });
}

/** Rolls back the last migration file of the project. The steps of plugins are never rolled back: they only go forward (DATA-24). */
export function rollbackMigration(options: MigrationsOptions = {}): Promise<string[]> {
  return withMigrator(options, ({ migrator }) => migrator.down());
}

export interface MigrationsStatus {
  readonly executed: readonly string[];
  readonly pending: readonly string[];
  readonly steps: { readonly applied: readonly string[]; readonly pending: readonly string[] };
}

export function migrationStatus(options: MigrationsOptions = {}): Promise<MigrationsStatus> {
  return withMigrator(options, async ({ migrator, steps, order }) => ({
    ...(await migrator.status()),
    steps: await migrator.pluginStatus(steps, order),
  }));
}

export interface PruneAuditOptions extends MigrationsOptions {
  readonly before: Date;
  /** Deletes when true; otherwise only counts. */
  readonly apply: boolean;
}

/**
 * The retention of the audit log (AUD-06): counts, or deletes, the entries before a date on `MIGRATE_DATABASE_URL`. The application role
 * cannot delete audit rows (DATA-25), so this runs only from the CLI, never from a route or a job.
 */
export async function pruneAudit(options: PruneAuditOptions): Promise<AuditPrune> {
  const project = await loadProject(options.cwd ?? process.cwd());
  const { env } = loadEnv({
    ...(options.env === undefined ? {} : { source: options.env }),
    envFile: join(project.root, '.env'),
    extra: envOwnersOf(project),
  });
  if (env.MIGRATE_DATABASE_URL === undefined || env.MIGRATE_DATABASE_URL === '') {
    throw new ServerError('MIGRATE_DATABASE_URL is not set.', {
      code: 'BK_MIGRATE_CONNECTION_MISSING',
      fix: 'Set MIGRATE_DATABASE_URL to the role that owns the schema. The application role cannot delete audit rows (DATA-25).',
    });
  }
  const db = await createDatabase(
    { ...env, DATABASE_URL: env.MIGRATE_DATABASE_URL, DATABASE_READ_URLS: [], DB_POOL_MAX: 1 },
    { entities: [] },
  );
  try {
    return await pruneAuditLog(db, { before: options.before, apply: options.apply });
  } finally {
    await db.close();
  }
}
