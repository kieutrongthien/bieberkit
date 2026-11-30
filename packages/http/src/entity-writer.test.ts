/**
 * BieberKit
 *
 * @file        packages/http/src/entity-writer.test.ts
 * @description Tests of the writer of an entity: the create and update of its routes as steps of a transaction of the caller, which refuse what the routes refuse (IO-01, IO-02, MOD-16).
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

import { createContainer, requestContext } from '@bieberkit/core';
import { uuid7 } from '@bieberkit/data';
import { AuditLog, entityOfSchema, OutboxEntry, runInTransaction } from '@bieberkit/data/orm';
import { defineEntity, f } from '@bieberkit/data/schema';
import { describe, expect, it } from 'vitest';
import * as z from 'zod/mini';
import { authorizationFor } from './authorization.ts';
import { entityApp, USER } from './entity-app.ts';
import type { EntityApp } from './entity-app.ts';
import { entityWriter } from './entity-routes.ts';
import type { EntityWriter } from './entity-routes.ts';
import type { RouteContext } from './route.ts';
import { TENANT } from './testing.ts';

const BASE = '/api/v1/crm/accounts';

function writerOf(app: EntityApp): EntityWriter {
  const schema = app.schemas.find((candidate) => entityOfSchema(candidate).name === 'crm.Account');
  if (schema === undefined) throw new Error('No Account schema.');
  return entityWriter(schema, { db: app.db, schemas: app.schemas });
}

/** A context of a job: no request, the principal of the person, and what the authorizer answers about them. */
function contextOf(app: EntityApp, allowed: boolean = true): RouteContext {
  return {
    params: {},
    query: {},
    body: undefined,
    headers: {},
    principal: USER,
    tenantId: TENANT,
    requestId: uuid7(),
    traceId: '0'.repeat(32),
    log: app.logger,
    services: createContainer().services,
    status: () => undefined,
    header: () => undefined,
    ...authorizationFor({ can: async () => allowed }, USER, { method: 'POST', path: BASE, headers: {}, ip: '' }),
  };
}

const inTenant = <T>(run: () => Promise<T>): Promise<T> =>
  requestContext.run({ requestId: uuid7(), tenantId: TENANT, userId: USER.id }, run);

const rolledBack = new Error('the dry run ends here');

const problemOf = (error: unknown): { code: unknown; errors: unknown } => ({
  code: Reflect.get(Object(error), 'code'),
  errors: Reflect.get(Object(error), 'errors'),
});

const count = async (app: EntityApp): Promise<number> => {
  const reply = await app.server.inject({ method: 'GET', url: `${BASE}?pageSize=100` });
  const rows: unknown = Reflect.get(Object(JSON.parse(reply.body)), 'data');
  return Array.isArray(rows) ? rows.length : -1;
};

describe('IO-01 the writer of an entity', () => {
  it('SCH-07 enforces a custom field schema on the create route and the import writer', async () => {
    const Article = defineEntity({
      name: 'cms.Article',
      table: 'cms_articles',
      fields: {
        id: f.id(),
        code: f.custom({
          column: { type: 'varchar', length: 32 },
          jsonSchema: { type: 'string' },
          zod: z.string().check(z.startsWith('article-')),
          tsType: 'string',
        }),
      },
      api: { create: true },
    });
    const app = await entityApp({}, undefined, [Article]);
    try {
      const schema = app.schemas.find((candidate) => entityOfSchema(candidate).name === Article.name);
      if (schema === undefined) throw new Error('Missing article schema');
      const writer = entityWriter(schema, { db: app.db, schemas: app.schemas });
      const create = (code: string) =>
        app.server.inject({ method: 'POST', url: '/api/v1/cms/articles', payload: { code } });
      expect((await create('article-valid')).statusCode).toBe(201);
      const refused = await create('invalid');
      expect(refused.statusCode).toBe(400);
      expect(JSON.parse(refused.body)).toMatchObject({ errors: [{ path: 'body.code', code: 'custom' }] });
      await expect(writer.prepare(contextOf(app), 'create', { code: 'invalid' })).rejects.toMatchObject({
        errors: [{ path: 'body.code', code: 'custom' }],
      });
    } finally {
      await app.db.close();
    }
  });

  it('IO-01 refuses a body exactly as the create route refuses it', async () => {
    const app = await entityApp();
    const writer = writerOf(app);
    for (const body of [
      { code: 'x'.repeat(40), name: 'Long code' },
      { code: 'A1' },
      { code: 'A2', name: 'Extra', tenantId: uuid7() },
      { code: 'A3', name: 'Text', visits: 'many' },
      { code: 'A4', name: 'Mail', email: 'no mail' },
    ]) {
      const reply = await app.server.inject({ method: 'POST', url: BASE, payload: body });
      expect(reply.statusCode, `the route takes ${JSON.stringify(body)}`).toBe(400);
      const refused = await inTenant(() =>
        writer.prepare(contextOf(app), 'create', body).then(
          () => 'accepted',
          (error: unknown) => problemOf(error),
        ),
      );
      const answered: unknown = JSON.parse(reply.body);
      expect(refused, `the writer on ${JSON.stringify(body)}`).toEqual(problemOf(answered));
    }
    await app.db.close();
  });

  it('IO-01 refuses a caller without the permission of the route', async () => {
    const app = await entityApp();
    const refused = await inTenant(() =>
      writerOf(app)
        .prepare(contextOf(app, false), 'create', { code: 'A1', name: 'One' })
        .catch((error: unknown) => problemOf(error).code),
    );
    expect(refused).toBe('HTTP_FORBIDDEN');
    await app.db.close();
  });

  it('IO-02 MOD-16 writes in the transaction of the caller, so that a rollback leaves nothing, not even a number', async () => {
    const app = await entityApp();
    const writer = writerOf(app);
    await inTenant(async () => {
      const ctx = contextOf(app);
      const body = await writer.prepare(ctx, 'create', { code: 'A1', name: 'One' });
      await expect(
        runInTransaction(app.db, async (em) => {
          await writer.create(ctx, em, body);
          throw rolledBack;
        }),
      ).rejects.toBe(rolledBack);
      expect(await count(app)).toBe(0);
      expect(await app.db.fork().count(AuditLog, {})).toBe(0);
      expect(await app.db.fork().count(OutboxEntry, {})).toBe(0);

      const id = await runInTransaction(app.db, (em) => writer.create(ctx, em, body));
      const reply = await app.server.inject({ method: 'GET', url: `${BASE}/${id}` });
      expect(JSON.parse(reply.body)).toMatchObject({ data: { code: 'A1', number: 'ACC-0001' } });
    });
    await app.db.close();
  });

  it('IO-03 API-13 finds a record by a value, and changes it only with the version that was read', async () => {
    const app = await entityApp();
    const writer = writerOf(app);
    await inTenant(async () => {
      const ctx = contextOf(app);
      const made = await writer.prepare(ctx, 'create', { code: 'A1', name: 'One' });
      const id = await runInTransaction(app.db, (em) => writer.create(ctx, em, made));
      const change = await writer.prepare(ctx, 'update', { name: 'Two' });
      const found = await runInTransaction(app.db, (em) => writer.find(ctx, em, 'code', 'A1'));
      expect(found).toEqual({ id, version: 1 });
      expect(await runInTransaction(app.db, (em) => writer.find(ctx, em, 'code', 'B9'))).toBeUndefined();
      await runInTransaction(app.db, (em) => writer.update(ctx, em, id, 1, change));
      const stale = await runInTransaction(app.db, (em) => writer.update(ctx, em, id, 1, change)).catch(
        (error: unknown) => problemOf(error).code,
      );
      expect(stale).toBe('DATA_VERSION_STALE');
      const reply = await app.server.inject({ method: 'GET', url: `${BASE}/${id}` });
      expect(JSON.parse(reply.body)).toMatchObject({ data: { name: 'Two', version: 2 } });
    });
    await app.db.close();
  });
});
