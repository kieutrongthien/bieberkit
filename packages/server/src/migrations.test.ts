/**
 * BieberKit
 *
 * @file        packages/server/src/migrations.test.ts
 * @description Tests of the migrate commands over a project: make from the entities, run the steps of the framework and of the plugins and then the files, status and rollback (DATA-08, DATA-24, DATA-25).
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

import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { makeMigration, migrateDevelopment, migrationStatus, rollbackMigration, runMigrations } from './migrations.ts';
import { makeProject, testEnv } from './testing/project.ts';
import type { Fixture } from './testing/project.ts';

const fixtures: Fixture[] = [];
afterEach(() => {
  for (const fixture of fixtures.splice(0)) fixture.cleanup();
});
const project = (files: Record<string, string> = {}): Fixture => {
  const made = makeProject(files);
  fixtures.push(made);
  return made;
};

const STEP_PLUGIN = (
  name: string,
  version: string,
  id: string,
  table: string,
): string => `import { definePlugin } from '@bieberkit/core';
export default definePlugin({
  name: '${name}', version: '${version}', core: '*', dialects: ['sqlite'],
  migrations: [{ plugin: '${name}', version: '${version}', id: '${id}', kind: 'expand',
    up: async (trx) => { await trx.schema.createTable('${table}').addColumn('id', 'varchar(10)', (c) => c.notNull()).execute(); } }],
});
`;

function withPlugin(): Fixture {
  const fixture = project();
  const name = '@bieberkit/plugin-a';
  const folder = join(fixture.root, 'node_modules', name);
  mkdirSync(folder, { recursive: true });
  writeFileSync(
    join(folder, 'package.json'),
    JSON.stringify({
      name,
      version: '1.0.0',
      type: 'module',
      exports: { '.': './index.mjs', './package.json': './package.json' },
    }),
  );
  writeFileSync(join(folder, 'index.mjs'), STEP_PLUGIN(name, '1.0.0', 'a-create', 'plugin_a'));
  writeFileSync(
    join(fixture.root, 'bieberkit.config.ts'),
    `import { defineConfig } from '@bieberkit/core';
export default defineConfig({ name: 'demo', author: 'Test <test@example.com>', license: 'UNLICENSED', database: { dialect: 'sqlite' }, tenancy: { mode: 'single' }, locales: { default: 'en', supported: ['en'] }, plugins: ['${name}'] });
`,
  );
  return fixture;
}

async function options(fixture: Fixture) {
  return { cwd: fixture.root, env: await testEnv(fixture.root) };
}

describe('DATA-08 the migrate commands over a project', () => {
  it('DATA-08 makes the first migration from the entities, in migrations/ of the project, and nothing when they agree with the snapshot', async () => {
    const fixture = project();
    const made = await makeMigration(await options(fixture));
    expect(made?.up.join('\n')).toMatch(/create table .?crm_people/i);
    expect(readdirSync(join(fixture.root, 'migrations')).toSorted()).toEqual([
      '.snapshot-sqlite.json',
      `${made?.name}.ts`,
    ]);
    expect(await makeMigration(await options(fixture))).toBeNull();
  });

  it('PLG-06 the migration of a module that extends an entity makes the table of the extension, and does not touch the table of the entity', async () => {
    const fixture = project({
      'apps/server/src/modules/seo/module.ts': `import { defineModule } from '@bieberkit/core';
import { defineExtension, f } from '@bieberkit/data';
export default defineModule({
  name: 'seo',
  extends: { 'crm.Person': defineExtension({ table: 'seo_person_ext', fields: { seoTitle: f.string({ max: 70 }).optional() } }) },
});
`,
    });
    const opts = await options(fixture);
    const made = await makeMigration(opts);
    const up = made?.up.join('\n') ?? '';
    expect(up).toMatch(/create table .?seo_person_ext/i);
    expect(up).toMatch(/create table .?crm_people/i);
    expect(up).not.toMatch(/alter table .?crm_people/i);
    const crm = /create table .?crm_people[^;]*;/i.exec(up)?.[0] ?? '';
    expect(crm).not.toContain('seo_title');
    const run = await runMigrations(opts);
    expect(run.migrations).toEqual([made?.name]);
    expect((await migrationStatus(opts)).pending).toEqual([]);
  });

  it('DATA-08 runs the steps of the framework and then the files of the project, and runs nothing the second time', async () => {
    const fixture = project();
    const opts = await options(fixture);
    const made = await makeMigration(opts);
    const first = await runMigrations(opts);
    expect(first.migrations).toEqual([made?.name]);
    expect(first.steps.applied.some((step) => step.startsWith('@bieberkit/data/'))).toBe(true);
    expect(first.steps.applied.some((step) => step.startsWith('@bieberkit/auth/'))).toBe(true);
    const second = await runMigrations(opts);
    expect(second.migrations).toEqual([]);
    expect(second.steps.applied).toEqual([]);
  });

  it('Q-07 makes the table of the scheduler locks with the sync queue too, because every driver is ticked under it', async () => {
    const fixture = project();
    const opts = await options(fixture);
    const done = await runMigrations(opts);
    expect(done.steps.applied).toContain('@bieberkit/queue/locks-create');
  });

  it('DATA-24 runs the steps that a plugin contributes, after the framework and in the boot order', async () => {
    const fixture = withPlugin();
    const done = await runMigrations(await options(fixture));
    expect(done.steps.applied.at(-1)).toBe('@bieberkit/plugin-a/a-create');
    expect(done.steps.applied[0]?.startsWith('@bieberkit/data/')).toBe(true);
  });

  it('DATA-08 status says what ran and what waits, for the files and for the steps', async () => {
    const fixture = withPlugin();
    const opts = await options(fixture);
    const made = await makeMigration(opts);
    const before = await migrationStatus(opts);
    expect(before.pending).toEqual([made?.name]);
    expect(before.executed).toEqual([]);
    expect(before.steps.pending).toContain('@bieberkit/plugin-a/a-create');
    await runMigrations(opts);
    const after = await migrationStatus(opts);
    expect(after.pending).toEqual([]);
    expect(after.executed).toEqual([made?.name]);
    expect(after.steps.pending).toEqual([]);
    expect(after.steps.applied).toContain('@bieberkit/plugin-a/a-create');
  });

  it('DATA-08 rolls back the last migration of the project and says which', async () => {
    const fixture = project();
    const opts = await options(fixture);
    await makeMigration(opts);
    await runMigrations(opts);
    const module = join(fixture.root, 'apps/server/src/modules/crm/module.ts');
    writeFileSync(
      module,
      readFileSync(module, 'utf8').replace('secretNote:', 'title: f.string({ max: 20 }).optional(), secretNote:'),
    );
    const second = await makeMigration(opts);
    await runMigrations(opts);
    expect(await rollbackMigration(opts)).toEqual([second?.name]);
    expect((await migrationStatus(opts)).pending).toEqual([second?.name]);
  });

  it('DATA-08 refuses a migration that drops something, and says which, until it is told to run it', async () => {
    const fixture = project();
    const opts = await options(fixture);
    await makeMigration(opts);
    await runMigrations(opts);
    writeFileSync(
      join(fixture.root, 'migrations', 'Migration20300101000000.ts'),
      "import { Migration } from '@bieberkit/data/migration';\nexport class Migration20300101000000 extends Migration {\n  override name = 'Migration20300101000000';\n  override up(): void {\n    this.addSql('alter table `crm_people` drop column `name`;');\n  }\n}\n",
    );
    await expect(runMigrations(opts)).rejects.toMatchObject({ code: 'DATA_MIGRATION_DESTRUCTIVE' });
    expect(existsSync(join(fixture.root, 'migrations'))).toBe(true);
  });
});

/**
 * A plugin of three releases of one change: the expand adds a nullable column, the contract backfills and then makes it required.
 * `withBackfill: false` leaves out the backfill, as a careless author would.
 */
function contractPlugin(withBackfill = true): string {
  return `import { definePlugin } from '@bieberkit/core';
import { setNotNull } from '@bieberkit/data/orm';
export default definePlugin({
  name: '@bieberkit/plugin-a', version: '3.0.0', core: '*', dialects: ['sqlite'],
  migrations: [
    { plugin: '@bieberkit/plugin-a', version: '1.0.0', id: 'create', kind: 'expand',
      up: async (trx) => { await trx.schema.createTable('plugin_a').addColumn('id', 'varchar(10)', (c) => c.notNull()).addColumn('label', 'varchar(20)').execute(); } },
    { plugin: '@bieberkit/plugin-a', version: '3.0.0', id: 'require', kind: 'contract', after: 'create',
      up: async (trx, dialect) => {
        ${withBackfill ? "await trx.updateTable('plugin_a').set({ label: '' }).where('label', 'is', null).execute();" : ''}
        await setNotNull(trx, dialect, 'plugin_a', 'label', 'varchar(20)');
      } },
  ],
});
`;
}

function withContractPlugin(withBackfill = true): Fixture {
  const fixture = withPlugin();
  writeFileSync(join(fixture.root, 'node_modules', '@bieberkit/plugin-a', 'index.mjs'), contractPlugin(withBackfill));
  return fixture;
}

/** What the old version of the code writes between two deploys: a row with no label. */
function oldVersionWrites(fixture: Fixture): void {
  const db = new DatabaseSync(join(fixture.root, 'test.db'));
  try {
    db.exec("insert into plugin_a (id, label) values ('old', null)");
  } finally {
    db.close();
  }
}

const labelRequired = (fixture: Fixture): boolean => {
  const db = new DatabaseSync(join(fixture.root, 'test.db'));
  try {
    const columns = db.prepare('pragma table_info(plugin_a)').all();
    return columns.some((column) => column['name'] === 'label' && column['notnull'] === 1);
  } finally {
    db.close();
  }
};

describe('DATA-08 expand then contract through the migrate role', () => {
  it('DATA-08 a contract step whose expand ran in the same deploy is refused with BK_MIGRATE_REFUSED, and the project files do not run', async () => {
    const fixture = withContractPlugin();
    const opts = { ...(await options(fixture)), deployId: 'deploy-1' };
    const made = await makeMigration(opts);
    await expect(runMigrations(opts)).rejects.toMatchObject({
      code: 'BK_MIGRATE_REFUSED',
      message: expect.stringContaining('@bieberkit/plugin-a/require'),
    });
    const status = await migrationStatus(opts);
    expect(status.steps.applied).toContain('@bieberkit/plugin-a/create');
    expect(status.steps.applied).not.toContain('@bieberkit/plugin-a/require');
    expect(status.steps.pending).toContain('@bieberkit/plugin-a/require');
    expect(status.executed).toEqual([]);
    expect(status.pending).toEqual([made?.name]);
  });

  it('DATA-08 the next deploy runs the contract and the project files, and the column is then required', async () => {
    const fixture = withContractPlugin();
    const opts = await options(fixture);
    await makeMigration(opts);
    await expect(runMigrations({ ...opts, deployId: 'deploy-1' })).rejects.toMatchObject({
      code: 'BK_MIGRATE_REFUSED',
    });
    expect(labelRequired(fixture)).toBe(false);
    const second = await runMigrations({ ...opts, deployId: 'deploy-2' });
    expect(second.steps.applied).toEqual(['@bieberkit/plugin-a/require']);
    expect(second.migrations).toHaveLength(1);
    expect(labelRequired(fixture)).toBe(true);
  });

  it('DATA-08 rows that the old version wrote between the two deploys are backfilled by the contract step', async () => {
    const fixture = withContractPlugin();
    const opts = await options(fixture);
    await expect(runMigrations({ ...opts, deployId: 'deploy-1' })).rejects.toMatchObject({
      code: 'BK_MIGRATE_REFUSED',
    });
    oldVersionWrites(fixture);
    await runMigrations({ ...opts, deployId: 'deploy-2' });
    const db = new DatabaseSync(join(fixture.root, 'test.db'));
    try {
      expect(db.prepare("select label from plugin_a where id = 'old'").get()).toEqual({ label: '' });
    } finally {
      db.close();
    }
  });

  it('DATA-08 a contract step with no backfill fails on such a row, and stays pending', async () => {
    const fixture = withContractPlugin(false);
    const opts = await options(fixture);
    await expect(runMigrations({ ...opts, deployId: 'deploy-1' })).rejects.toMatchObject({
      code: 'BK_MIGRATE_REFUSED',
    });
    oldVersionWrites(fixture);
    await expect(runMigrations({ ...opts, deployId: 'deploy-2' })).rejects.toMatchObject({
      code: 'DATA_MIGRATION_STEP_FAILED',
    });
    expect((await migrationStatus(opts)).steps.pending).toContain('@bieberkit/plugin-a/require');
    expect(labelRequired(fixture)).toBe(false);
  });

  it('DATA-08 a retry of the same deploy does not run the contract that the first try refused', async () => {
    const fixture = withContractPlugin();
    const opts = { ...(await options(fixture)), deployId: 'deploy-1' };
    await expect(runMigrations(opts)).rejects.toMatchObject({ code: 'BK_MIGRATE_REFUSED' });
    await expect(runMigrations(opts)).rejects.toMatchObject({ code: 'BK_MIGRATE_REFUSED' });
    expect(labelRequired(fixture)).toBe(false);
  });

  it('DATA-08 DEPLOY_ID of the environment names the run, so every try of one release is one deploy', async () => {
    const fixture = withContractPlugin();
    const base = await options(fixture);
    const opts = { cwd: fixture.root, env: { ...base.env, DEPLOY_ID: 'release-7' } };
    await expect(runMigrations(opts)).rejects.toMatchObject({ code: 'BK_MIGRATE_REFUSED' });
    await expect(runMigrations(opts)).rejects.toMatchObject({ code: 'BK_MIGRATE_REFUSED' });
    const next = await runMigrations({ cwd: fixture.root, env: { ...base.env, DEPLOY_ID: 'release-8' } });
    expect(next.steps.deployId).toBe('release-8');
    expect(labelRequired(fixture)).toBe(true);
  });

  it('DATA-08 two migrate roles of one release do not run the contract: the one that waited for the lock finds the expand done', async () => {
    const fixture = withContractPlugin();
    const opts = { ...(await options(fixture)), deployId: 'release-9' };
    const runs = await Promise.allSettled([runMigrations(opts), runMigrations(opts)]);
    expect(runs.every((run) => run.status === 'rejected')).toBe(true);
    expect(labelRequired(fixture)).toBe(false);
    const ledger = await migrationStatus(opts);
    expect(ledger.steps.applied.filter((step) => step === '@bieberkit/plugin-a/create')).toHaveLength(1);
  });
});

const NOTES = `import { defineModule } from '@bieberkit/core';
import { defineEntity, f } from '@bieberkit/data';

const Note = defineEntity({ name: 'notes.Note', table: 'notes_notes', fields: { id: f.id(), title: f.string({ max: 80 }) } });
export default defineModule({ name: 'notes', entities: [Note] });
`;

const tablesOf = (fixture: Fixture): string[] => {
  const db = new DatabaseSync(join(fixture.root, 'test.db'));
  try {
    return db
      .prepare("select name from sqlite_master where type = 'table'")
      .all()
      .map((row) => String(row['name']));
  } finally {
    db.close();
  }
};

describe('ADR 0069 the development database is made by the migrations', () => {
  it('ADR 0069 a migration that is made has the header of the project, so that bieberkit check passes on it', async () => {
    const fixture = project();
    const made = await makeMigration(await options(fixture));
    const text = readFileSync(join(fixture.root, 'migrations', `${made?.name}.ts`), 'utf8');
    expect(text.startsWith('/**\n * demo\n')).toBe(true);
    expect(text).toContain(` * @file        migrations/${made?.name}.ts`);
    expect(text).toContain(' * @license     UNLICENSED');
  });

  it('ADR 0069 with no migration, dev writes initial and applies it, with the steps, and a second start does nothing', async () => {
    const fixture = project();
    const opts = await options(fixture);
    const first = await migrateDevelopment(opts);
    expect(first.made).toMatch(/_initial$/);
    expect(first.migrations).toEqual([first.made]);
    expect(tablesOf(fixture)).toEqual(expect.arrayContaining(['crm_people', 'bk_migrations', 'bk_auth_users']));
    expect(readFileSync(join(fixture.root, 'migrations', `${first.made}.ts`), 'utf8')).toContain(
      '@license     UNLICENSED',
    );
    const second = await migrateDevelopment(opts);
    expect(second).toMatchObject({ made: undefined, migrations: [] });
  });

  it('ADR 0069 an entity that the snapshot does not know stops dev with BK_DEV_MIGRATION_PENDING and the command to run, and nothing is made', async () => {
    const fixture = project();
    const opts = await options(fixture);
    await migrateDevelopment(opts);
    mkdirSync(join(fixture.root, 'apps/server/src/modules/notes'), { recursive: true });
    writeFileSync(join(fixture.root, 'apps/server/src/modules/notes/module.ts'), NOTES);
    await expect(migrateDevelopment(opts)).rejects.toMatchObject({
      code: 'BK_DEV_MIGRATION_PENDING',
      fix: expect.stringContaining('bieberkit migrate:make'),
    });
    expect(tablesOf(fixture)).not.toContain('notes_notes');
    expect(readdirSync(join(fixture.root, 'migrations'))).toHaveLength(2);
    const made = await makeMigration(opts);
    const next = await migrateDevelopment(opts);
    expect(next).toMatchObject({ made: undefined, migrations: [made?.name] });
    expect(tablesOf(fixture)).toContain('notes_notes');
  });

  it('ADR 0069 a database that already has every table of the entities takes initial as run, and its rows stay', async () => {
    const fixture = project();
    const opts = await options(fixture);
    const db = new DatabaseSync(join(fixture.root, 'test.db'));
    db.exec("create table crm_people (id varchar(36) primary key, name varchar(50), marker varchar(5) default 'kept')");
    db.exec("insert into crm_people (id, name) values ('a', 'Ann')");
    db.close();
    const run = await migrateDevelopment(opts);
    expect(run.made).toMatch(/_initial$/);
    expect(run.migrations).toEqual([]);
    const after = new DatabaseSync(join(fixture.root, 'test.db'));
    expect(after.prepare('select marker from crm_people').all()).toEqual([{ marker: 'kept' }]);
    after.close();
  });

  it('ADR 0069 a database that has some of the tables and not all is DATA_MIGRATION_OBJECT_EXISTS, with the way out', async () => {
    const fixture = project({ 'apps/server/src/modules/notes/module.ts': NOTES });
    const opts = await options(fixture);
    const db = new DatabaseSync(join(fixture.root, 'test.db'));
    db.exec('create table crm_people (id varchar(36) primary key)');
    db.close();
    await expect(migrateDevelopment(opts)).rejects.toMatchObject({
      code: 'DATA_MIGRATION_OBJECT_EXISTS',
      fix: expect.stringContaining('empty database'),
    });
  });
});
