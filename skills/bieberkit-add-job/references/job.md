<!--
  BieberKit

  @file        skills/bieberkit-add-job/references/job.md
  @description A complete job with a schedule and an event subscription, compiled by the tests of the repository.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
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

# A job, a schedule and a subscription

The job `crm.send-digest` counts the open deals of the entity `crm.Deal` and writes an audit entry. A service of the module binds the database when the container makes it, so the job can reach it. The module runs the job every morning, and also when someone asks for a digest with the event `crm.digest.requested`.

```ts title="apps/server/src/modules/crm/entities/deal.ts"
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';

export const Deal: EntityDef<'crm.Deal'> = defineEntity({
  name: 'crm.Deal',
  table: 'crm_deals',
  fields: {
    id: f.id(),
    title: f.string({ min: 1, max: 200 }),
    stage: f.oneOf(['open', 'won', 'lost']).default('open').index(),
  },
  permissions: {
    read: 'crm.deal.read',
    create: 'crm.deal.create',
    update: 'crm.deal.update',
    delete: 'crm.deal.delete',
  },
  api: { list: true, get: true, create: true },
});
```

```ts title="apps/server/src/modules/crm/services/digest.ts"
import { recordAudit, runInTransaction } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { HttpError } from '@bieberkit/http';

type EntityManager = Parameters<Parameters<typeof runInTransaction>[1]>[0];

/** The ORM class of an entity, found by its name (the first-party plugins do the same). */
const classOf = (em: EntityManager, name: string): abstract new (...args: never[]) => object =>
  em.getMetadata().getByClassName(name).class;

export interface DigestService {
  /** Counts the open deals of the tenant of the request, and records that a digest was made. */
  make(): Promise<{ open: number }>;
}

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    digest: DigestService;
  }
}

/** A job is declared before the container boots, so the service puts what the job needs here when it is made. */
const bound: { current?: DigestService } = {};

export const digestOf = (): DigestService => {
  if (bound.current === undefined) {
    throw new HttpError(
      'CRM_NOT_READY',
      500,
      'The digest job ran before the digest service was made.',
      'Boot the container of the process before the worker starts.',
    );
  }
  return bound.current;
};

export function createDigestService(db: Database): DigestService {
  const service: DigestService = {
    make: () =>
      runInTransaction(db, async (em) => {
        const open = await em.count(classOf(em, 'crm.Deal'), { stage: 'open' });
        recordAudit(em, { action: 'crm.digest.made', data: { open } });
        await em.flush();
        return { open };
      }),
  };
  bound.current = service;
  return service;
}
```

```ts title="apps/server/src/modules/crm/jobs/send-digest.ts"
import { defineJob } from '@bieberkit/queue';
import type { JobDef } from '@bieberkit/queue';
import * as z from 'zod/mini';
import { digestOf } from '../services/digest.ts';

interface DigestInput {
  readonly reason?: string | undefined;
}

/** Delivery is at least once (Q-01): making a digest twice is harmless, because it only counts and records. */
export const sendDigest: JobDef<DigestInput> = defineJob<DigestInput>({
  name: 'crm.send-digest',
  input: z.object({ reason: z.optional(z.string()) }),
  attempts: 5,
  backoffMs: (attempt: number) => Math.min(60_000, 1000 * 2 ** attempt),
  handler: async (input: DigestInput, context) => {
    const { open } = await digestOf().make();
    context.log.info('digest made', { open, reason: input.reason ?? 'schedule', attempt: context.attempt });
  },
});
```

```ts title="apps/server/src/modules/crm/module.ts"
import { defineModule } from '@bieberkit/core';
import type { ModuleDef } from '@bieberkit/core';
import { Deal } from './entities/deal.ts';
import { sendDigest } from './jobs/send-digest.ts';
import { createDigestService } from './services/digest.ts';

const definition: ModuleDef = defineModule({
  name: 'crm',
  entities: [Deal],
  jobs: [sendDigest],
  // Every day at 06:00 UTC, by the scheduler role.
  schedules: [{ job: sendDigest, cron: '0 6 * * *', input: {} }],
  // When any code emits crm.digest.requested, the worker runs the job. `map` builds its input from the message of the outbox.
  subscriptions: [
    {
      event: 'crm.digest.requested',
      job: sendDigest,
      map: (message) => ({ reason: String(Reflect.get(Object(message.payload), 'reason') ?? 'event') }),
    },
  ],
  services: {
    digest: {
      scope: 'singleton',
      deps: ['database'],
      create: (services) => createDigestService(services.database),
    },
  },
});

export default definition;
```

## How to test it

```text
const app = await createTestApp({ modules: [crm] });
// emit the event in a transaction (a service does it), then deliver it to the job:
await runInTransaction(app.db, async (em) => {
  emitEvent(em, { name: 'crm.digest.requested', payload: { reason: 'manual' } });
  await em.flush();
});
await app.runOutbox();
// the job ran on the sync queue; read its effect (an audit entry, a row, a line of the log: objects with `message` and `fields`):
expect(app.logger.lines.some((line) => line.message === 'digest made')).toBe(true);
```

To prove the second run is harmless, deliver the same event twice (or call the handler twice) and assert that the state is the same. To prove a failure is retried, make the handler throw once and assert that the job ran twice (`context.attempt`).

## Tenants

A schedule runs with no tenant, and so does a job started by an event that was emitted outside a request. A job over an entity with `tenant: true` then fails with `DATA_TENANT_REQUIRED`, and is retried until it is dead. This example uses an entity with no tenant for that reason. For a tenant entity, take the tenant from the event payload and run the work in `runAsTenant(tenantId, fn)` from `@bieberkit/data/orm`, or, for a report over every tenant, in `db.asSystem('why', fn)`, which writes an audit entry.

## Cron

Five fields, in UTC: minute, hour, day of month, month, day of week. `*/15 * * * *` is every fifteen minutes, `0 6 * * 1-5` is 06:00 on weekdays. A cron that does not parse, or a job scheduled twice, stops the boot. A schedule is held by a row lock, so two schedulers run a tick once. A tick that was missed (the scheduler was down) is skipped, not replayed.

## Queues

`queue: 'critical' | 'default' | 'reports'`. A worker takes the queues it is given. Put slow, rare work (exports, reports) on `reports` so it never delays `default`.

## Many steps instead of one job

A job that must survive a crash between steps, wait for a timer or undo what it did is a workflow: `bieberkit-add-workflow`.
