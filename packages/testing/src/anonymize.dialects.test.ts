/**
 * BieberKit
 *
 * @file        packages/testing/src/anonymize.dialects.test.ts
 * @description Tests of anonymizeRecord on the three dialects: the placeholder of each kind, the row and its audit that stay, and the entry that it writes (PDP-03, PDP-04).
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

import { expect, it } from 'vitest';
import { defineModule } from '@bieberkit/core';
import { defineEntity, f } from '@bieberkit/data';
import { anonymizeRecord, AuditLog, recordAudit, runAsTenant, runInTransaction } from '@bieberkit/data/orm';
import { createTestApp, describeDialects } from './index.ts';
import type { TestApp } from './index.ts';

const Customer = defineEntity({
  name: 'shop.Customer',
  table: 'shop_customers',
  tenant: true,
  fields: {
    id: f.id(),
    name: f.string({ max: 50 }),
    email: f.email().unique().pii(),
    handle: f.string({ max: 30 }).pii(),
    phone: f.string({ max: 20 }).optional().pii(),
    note: f.text({ max: 100 }).optional(),
    updatedAt: f.updatedAt(),
  },
  retention: { after: '24 months', action: 'anonymize' },
});
const shop = defineModule({ name: 'shop', entities: [Customer] });

const rawOf = (app: TestApp, id: string): Promise<Record<string, unknown>> =>
  runAsTenant(app.tenant, async () => {
    const em = app.db.fork();
    const row = await em.findOneOrFail(em.getMetadata().getByClassName(Customer.name).class, { id });
    return { ...row };
  });

/** Anonymizes the rows with these ids in one transaction, as the retention job and a deletion request do. */
const anonymize = (app: TestApp, ids: readonly string[]): Promise<void> =>
  runAsTenant(app.tenant, () =>
    runInTransaction(app.db, async (em) => {
      const entity = em.getMetadata().getByClassName(Customer.name).class;
      for (const row of await em.find(entity, { id: { $in: [...ids] } })) anonymizeRecord(em, Customer, row);
      await em.flush();
    }),
  );

const audits = (app: TestApp, action: string) =>
  runAsTenant(app.tenant, () => app.db.fork().find(AuditLog, { action }, { orderBy: { id: 'asc' } }));

describeDialects('PDP-03 PDP-04 anonymizing a record', ({ open }) => {
  async function boot() {
    const app = await createTestApp({ modules: [shop], open });
    const [first, second] = await app.factory(Customer).createMany(2, { phone: '0909 111 222', note: 'vip' });
    return { app, first: String(first?.['id']), second: String(second?.['id']) };
  }

  it('PDP-04 an optional pii field becomes null, a required one a placeholder of its kind, and the other fields stay', async () => {
    const { app, first } = await boot();
    await anonymize(app, [first]);
    const row = await rawOf(app, first);
    expect(row['phone']).toBeNull();
    expect(row['handle']).toBe('[removed]');
    expect(row['email']).toBe(`removed+${first}@invalid`);
    expect(row['note']).toBe('vip');
    expect(row['name']).toEqual(expect.any(String));
    await app.close();
  });

  it('PDP-04 a unique pii field stays unique when two rows are anonymized', async () => {
    const { app, first, second } = await boot();
    await anonymize(app, [first, second]);
    const emails = [String((await rawOf(app, first))['email']), String((await rawOf(app, second))['email'])];
    expect(new Set(emails).size).toBe(2);
    await app.close();
  });

  it('PDP-04 the row is kept with its id and a mark of when it was anonymized, and the mark tells a second run to skip it', async () => {
    const { app, first } = await boot();
    const before = Date.now();
    await anonymize(app, [first]);
    const row = await rawOf(app, first);
    expect(row['id']).toBe(first);
    expect(row['anonymizedAt']).toBeInstanceOf(Date);
    expect(new Date(String(row['anonymizedAt'])).getTime()).toBeGreaterThanOrEqual(before - 1000);
    await app.close();
  });

  it('PDP-04 it writes one entry that names the fields and holds no value, and leaves the audit of earlier changes as it was', async () => {
    const { app, first } = await boot();
    await runAsTenant(app.tenant, () =>
      runInTransaction(app.db, async (em) => {
        recordAudit(em, {
          action: 'shop.Customer.update',
          entity: Customer.name,
          recordId: first,
          data: { email: 'x@y.test' },
          piiOf: Customer,
        });
        await em.flush();
      }),
    );
    const earlier = (await audits(app, 'shop.Customer.update')).map((row) => String(row.data));
    await anonymize(app, [first]);
    const written = await audits(app, 'shop.Customer.anonymized');
    expect(written).toHaveLength(1);
    expect(written[0]).toMatchObject({ entity: Customer.name, recordId: first });
    const data = Object(JSON.parse(String(written[0]?.data)));
    expect(data.fields).toEqual(['email', 'handle', 'phone']);
    expect(String(written[0]?.data)).not.toContain('0909');
    expect((await audits(app, 'shop.Customer.update')).map((row) => String(row.data))).toEqual(earlier);
    await app.close();
  });

  it('PDP-04 a row that was anonymized is not anonymized again: no second entry, and the placeholders do not change', async () => {
    const { app, first } = await boot();
    await anonymize(app, [first]);
    const once = await rawOf(app, first);
    await anonymize(app, [first]);
    expect(await audits(app, 'shop.Customer.anonymized')).toHaveLength(1);
    expect(await rawOf(app, first)).toEqual(once);
    await app.close();
  });
});
