/**
 * BieberKit
 *
 * @file        packages/server/src/tenancy.test.ts
 * @description Tests of the tenant of a project: in `single` there is one default tenant, whose events reach the runs and the streams, and in `shared-schema` a request without one is refused (CFG-11, DATA-19).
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

import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  currentTenantId,
  DEFAULT_TENANT,
  emitEvent,
  entityEventName,
  runAsTenant,
  runInTransaction,
  runInUnitOfWork,
} from '@bieberkit/data/orm';
import { afterEach, describe, expect, inject, it } from 'vitest';
import { boot } from './boot.ts';
import type { Running } from './boot.ts';
import { seed } from './seed.ts';
import { pick, readUntil, signIn } from './testing/client.ts';
import type { SignedIn } from './testing/client.ts';
import { makeProject, testEnv } from './testing/project.ts';
import type { Fixture } from './testing/project.ts';

const PACKAGES = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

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

/** An entity with a tenant and a transition, a workflow that waits for that transition, and a public route that starts a run. */
const SALES = `import * as z from 'zod/mini';
import { defineModule, requestContext } from '@bieberkit/core';
import { defineEntity, f } from '@bieberkit/data';
import { defineWorkflow, waitForTransition } from '@bieberkit/workflows';
import { loadGrants } from '@bieberkit/auth';

const Deal = defineEntity({
  name: 'sales.Deal',
  table: 'sales_deals',
  tenant: true,
  fields: {
    id: f.id(),
    name: f.string({ min: 1, max: 50 }),
    status: f.state({
      initial: 'draft',
      transitions: { approve: { from: ['draft'], to: 'approved', permission: 'sales.deal.approve' } },
    }),
  },
  permissions: { read: 'sales.deal.read', create: 'sales.deal.create' },
  api: { list: true, get: true, create: true },
});

const approved = waitForTransition({
  name: 'approved',
  entity: 'sales.Deal',
  transition: 'approve',
  recordId: (context) => context.input.dealId,
});

const approval = defineWorkflow({
  name: 'sales.approval',
  input: z.object({ dealId: z.string() }),
  steps: [approved],
});

/** A step has no services, so the route that starts the run keeps the database for it. */
let database;

/** After the wait, a step reads the roles of a person as the rights of a request and as project code would. */
const review = defineWorkflow({
  name: 'sales.review',
  input: z.object({ dealId: z.string(), userId: z.string() }),
  steps: [
    approved,
    {
      name: 'look',
      run: async (context) => ({
        request: requestContext.get()?.tenantId ?? null,
        context: context.tenantId ?? null,
        ofRequest: (await loadGrants(database, requestContext.get()?.tenantId, context.input.userId)).roles,
        ofContext: (await loadGrants(database, context.tenantId, context.input.userId)).roles,
      }),
    },
  ],
});

const start = {
  method: 'GET',
  url: '/api/v1/sales/start/:dealId',
  public: true,
  schema: { response: { 200: { type: 'object', additionalProperties: true } } },
  handler: async (ctx) => ctx.services.workflows.start(approval, { dealId: ctx.params.dealId }),
};

const startReview = {
  method: 'GET',
  url: '/api/v1/sales/review/:dealId/:userId',
  public: true,
  schema: { response: { 200: { type: 'object', additionalProperties: true } } },
  handler: async (ctx) => {
    database = ctx.services.database;
    return ctx.services.workflows.start(review, { dealId: ctx.params.dealId, userId: ctx.params.userId });
  },
};

export default defineModule({
  name: 'sales',
  entities: [Deal],
  workflows: [approval, review],
  routes: [start, startReview],
});
`;

/** What `db:seed` does in a project: the role is made outside any request, so it is of the nil tenant. */
const SALES_SEED = `import { assignRole, AuthUser, createRole } from '@bieberkit/auth';
import { runInUnitOfWork } from '@bieberkit/data/orm';
export default async function seed(services) {
  const roleId = await createRole(services.database, {
    name: 'sales',
    permissions: ['sales.deal.read', 'sales.deal.create', 'sales.deal.approve'],
  });
  const user = await runInUnitOfWork(services.database, (em) => em.findOne(AuthUser, { email: 'person@example.com' }));
  await assignRole(services.database, { roleId, userId: user.id });
}
`;

/** A booted `single` project with the sales module, and a signed-in person who has the role that the seed made. */
async function salesProject(extra: Record<string, string> = {}) {
  const fixture = makeProject({
    'apps/server/src/modules/sales/module.ts': SALES,
    'apps/server/src/seed.ts': SALES_SEED,
  });
  fixtures.push(fixture);
  symlinkSync(join(PACKAGES, 'auth'), join(fixture.root, 'node_modules/@bieberkit/auth'), 'dir');
  const env = await testEnv(fixture.root, extra);
  const one = await boot({ role: 'dev', cwd: fixture.root, env });
  running.push(one);
  const person = await signIn(one.port, env);
  await seed({ cwd: fixture.root, env });
  return { one, env, person };
}

/** Makes a deal over the API, as the admin does. */
async function createDeal(person: SignedIn): Promise<{ readonly id: string; readonly version: number }> {
  const response = await fetch(`${person.base}/api/v1/sales/deals`, {
    method: 'POST',
    headers: person.headers,
    body: JSON.stringify({ name: 'Deal' }),
  });
  const body: unknown = await response.json();
  expect([response.status, body]).toMatchObject([201, { data: { name: 'Deal' } }]);
  return { id: String(pick(body, 'data', 'id')), version: Number(pick(body, 'data', 'version')) };
}

describe('CFG-11 the events of a project with one tenant', () => {
  it('WF-04 CFG-11 a run that waits for a transition resumes when a request makes it', async () => {
    const { one, person } = await salesProject();
    const deal = await createDeal(person);
    const started = await fetch(`${person.base}/api/v1/sales/start/${deal.id}`);
    expect(started.status).toBe(200);
    const runId = String(pick(await started.json(), 'runId'));
    const statusOf = async (): Promise<unknown> => {
      const rows: { status: string }[] = await one.database.orm.em
        .getConnection()
        .execute('select status from bk_workflow_runs where id = ?', [runId]);
      return rows[0]?.status;
    };
    await expect.poll(statusOf, { timeout: 10_000 }).toBe('waiting');
    const approved = await fetch(`${person.base}/api/v1/sales/deals/${deal.id}/actions/approve`, {
      method: 'POST',
      headers: { ...person.headers, 'if-match': String(deal.version) },
      body: '{}',
    });
    expect(approved.status).toBe(200);
    await expect.poll(statusOf, { timeout: 10_000 }).toBe('completed');
  }, 60_000);

  it.each(['a request makes the transition', 'an event names the default tenant'] as const)(
    'DATA-09 CFG-11 a step has the roles of a request of the project when %s',
    async (wake) => {
      const { one, person } = await salesProject();
      const deal = await createDeal(person);
      const started = await fetch(`${person.base}/api/v1/sales/review/${deal.id}/${person.userId}`);
      expect(started.status).toBe(200);
      const runId = String(pick(await started.json(), 'runId'));
      const runOf = async (): Promise<{ status: string; outputs: string } | undefined> => {
        const rows: { status: string; outputs: string }[] = await one.database.orm.em
          .getConnection()
          .execute('select status, outputs from bk_workflow_runs where id = ?', [runId]);
        return rows[0];
      };
      await expect.poll(async () => (await runOf())?.status, { timeout: 10_000 }).toBe('waiting');
      const emitted = async (): Promise<number> => {
        await runAsTenant(DEFAULT_TENANT, () =>
          runInTransaction(one.database, async (em) => {
            emitEvent(em, { name: entityEventName('sales.Deal', 'approve'), payload: { id: deal.id } });
          }),
        );
        return 200;
      };
      const requested = async (): Promise<number> => {
        const answer = await fetch(`${person.base}/api/v1/sales/deals/${deal.id}/actions/approve`, {
          method: 'POST',
          headers: { ...person.headers, 'if-match': String(deal.version) },
          body: '{}',
        });
        return answer.status;
      };
      expect(await (wake === 'an event names the default tenant' ? emitted : requested)()).toBe(200);
      await expect.poll(async () => (await runOf())?.status, { timeout: 10_000 }).toBe('completed');
      const outputs: unknown = JSON.parse(String((await runOf())?.outputs));
      expect(pick(outputs, 'look')).toEqual({
        request: null,
        context: null,
        ofRequest: ['sales'],
        ofContext: ['sales'],
      });
    },
    60_000,
  );

  // Needs a Valkey (QUEUE_TEST_REDIS_URL), like the other tests of the stream: without one it is skipped.
  const valkey = inject('queueRedisUrl');
  it.skipIf(valkey === '')(
    'RT-01 CFG-11 a write reaches the stream of a person whose role is of the nil tenant, and no one with no role',
    async () => {
      const { one, env, person } = await salesProject({ REDIS_URL: valkey });
      const stranger = await signIn(one.port, env, 'stranger@example.com');
      const stream = await fetch(`${person.base}/api/v1/events`, { headers: { cookie: person.cookie } });
      const other = await fetch(`${stranger.base}/api/v1/events`, { headers: { cookie: stranger.cookie } });
      expect([stream.status, other.status]).toEqual([200, 200]);
      const deal = await createDeal(person);
      const text = await readUntil(stream, /event: signal/);
      expect(text).toContain('event: signal');
      expect(text).toContain(`"entity":"sales.Deal","id":"${deal.id}"`);
      expect(await readUntil(other, /event: signal/, 1000)).not.toContain('event: signal');
    },
    60_000,
  );
});
