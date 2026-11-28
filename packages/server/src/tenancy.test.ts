/**
 * BieberKit
 *
 * @file        packages/server/src/tenancy.test.ts
 * @description Tests of the tenant of a project: in `single` there is one default tenant, in `shared-schema` a request without one is refused (CFG-11, DATA-19).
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

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { currentTenantId, DEFAULT_TENANT, runAsTenant, runInUnitOfWork } from '@bieberkit/data/orm';
import { afterEach, describe, expect, it } from 'vitest';
import { boot } from './boot.ts';
import type { Running } from './boot.ts';
import { seed } from './seed.ts';
import { makeProject, testEnv } from './testing/project.ts';
import type { Fixture } from './testing/project.ts';

const fixtures: Fixture[] = [];
const running: Running[] = [];
afterEach(async () => {
  for (const one of running.splice(0)) await one.stop();
  for (const fixture of fixtures.splice(0)) fixture.cleanup();
});

/** A module with a tenant entity: one public route writes a note and answers the tenants that it and the request have. */
const NOTES = `import { defineModule } from '@bieberkit/core';
import { defineEntity, f } from '@bieberkit/data';
import { runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';

const Note = defineEntity({
  name: 'notes.Note',
  table: 'notes_notes',
  tenant: true,
  fields: { id: f.id(), text: f.string({ min: 1, max: 50 }) },
});

const classOf = (em) => em.getMetadata().getByClassName('notes.Note').class;

const probe = {
  method: 'GET',
  url: '/api/v1/notes/probe',
  public: true,
  schema: {
    response: {
      200: {
        type: 'object',
        properties: { request: { type: ['string', 'null'] }, rows: { type: 'array', items: { type: 'string' } } },
        required: ['request', 'rows'],
      },
    },
  },
  handler: async (ctx) => {
    await runInTransaction(ctx.services.database, async (em) => {
      em.create(classOf(em), { text: 'one' });
      await em.flush();
    });
    const rows = await runInUnitOfWork(ctx.services.database, (em) => em.find(classOf(em), {}));
    return { request: ctx.tenantId ?? null, rows: rows.map((row) => row.tenantId) };
  },
};

export default defineModule({ name: 'notes', entities: [Note], routes: [probe] });
`;

const SEED = `import { runInTransaction } from '@bieberkit/data/orm';
export default async function seed(services) {
  await runInTransaction(services.database, async (em) => {
    em.create(em.getMetadata().getByClassName('notes.Note').class, { text: 'seeded' });
    await em.flush();
  });
}
`;

const config = (mode: 'single' | 'shared-schema'): string => `import { defineConfig } from '@bieberkit/core';
export default defineConfig({
  name: 'demo', author: 'Test <test@example.com>', license: 'UNLICENSED', database: { dialect: 'sqlite' },
  tenancy: { mode: '${mode}' }, locales: { default: 'en', supported: ['en'] }, plugins: [],
});
`;

async function project(mode: 'single' | 'shared-schema') {
  const fixture = makeProject({
    'apps/server/src/modules/notes/module.ts': NOTES,
    'apps/server/src/seed.ts': SEED,
    'bieberkit.config.ts': config(mode),
  });
  fixtures.push(fixture);
  const env = await testEnv(fixture.root);
  const start = async (): Promise<Running> => {
    const one = await boot({ role: 'dev', cwd: fixture.root, env });
    running.push(one);
    return one;
  };
  const configure = (next: 'single' | 'shared-schema'): void => {
    const path = join(fixture.root, 'bieberkit.config.ts');
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, config(next));
  };
  return { root: fixture.root, env, start, configure };
}

const probe = async (one: Running): Promise<{ status: number; body: Record<string, unknown> }> => {
  const response = await fetch(`http://127.0.0.1:${String(one.port)}/api/v1/notes/probe`);
  return { status: response.status, body: Object(await response.json()) };
};

const tenantsOf = (one: Running): Promise<unknown[]> =>
  runInUnitOfWork(one.database, async (em) =>
    (await em.find(em.getMetadata().getByClassName('notes.Note').class, {})).map((row) =>
      Reflect.get(Object(row), 'tenantId'),
    ),
  );

describe('CFG-11 a project with one tenant', () => {
  it('CFG-11 a tenant entity works with no header, its rows are of the default tenant, and the request has no tenant', async () => {
    const { start } = await project('single');
    const answer = await probe(await start());
    expect(answer.status).toBe(200);
    expect(answer.body).toEqual({ request: null, rows: [DEFAULT_TENANT] });
  });

  it('CFG-11 the seed writes into the default tenant, and leaves no default behind', async () => {
    const { root, env, start } = await project('single');
    const one = await start();
    await one.stop();
    running.pop();
    await seed({ cwd: root, env });
    expect(currentTenantId()).toBeUndefined();
    expect((await probe(await start())).body['rows']).toEqual([DEFAULT_TENANT, DEFAULT_TENANT]);
  });

  it('CFG-11 what was written is that of the default tenant after the project turns to shared-schema', async () => {
    const { start, configure } = await project('single');
    const first = await start();
    await probe(first);
    await first.stop();
    running.pop();
    expect(currentTenantId()).toBeUndefined();
    configure('shared-schema');
    const second = await start();
    expect(await runAsTenant(DEFAULT_TENANT, () => tenantsOf(second))).toEqual([DEFAULT_TENANT]);
    expect(await runAsTenant('01900000-0000-7000-8000-0000000000ff', () => tenantsOf(second))).toEqual([]);
  });

  it('DATA-19 in shared-schema, a request with no tenant is still refused', async () => {
    const { start } = await project('shared-schema');
    const answer = await probe(await start());
    expect(answer.status).toBe(400);
    expect(answer.body['code']).toBe('DATA_TENANT_REQUIRED');
  });
});
