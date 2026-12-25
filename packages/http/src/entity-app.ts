/**
 * BieberKit
 *
 * @file        packages/http/src/entity-app.ts
 * @description A server over an in-memory database with sample entities, for the tests of the entity routes (M1.3).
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

import * as z from 'zod/mini';
import { createDatabase, compileEntities } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import type { OrmSchema } from '@bieberkit/data/orm';
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';
import type { BulkQueue } from './bulk.ts';
import { registerEntityRoutes } from './entity-routes.ts';
import type { HttpServerOptions } from './server.ts';
import { testServer, TENANT } from './testing.ts';
import type { MemoryLogger } from './testing.ts';
import type { HttpEnv, HttpServer } from './server.ts';
import type { Authorizer, Principal } from './ports.ts';

export const Person: EntityDef<'crm.Person'> = defineEntity({
  name: 'crm.Person',
  table: 'crm_people',
  api: { list: true, get: true, create: true },
  admin: { title: 'name' },
  fields: { id: f.id(), name: f.string({ min: 1, max: 50 }) },
});

export const Account: EntityDef<'crm.Account'> = defineEntity({
  name: 'crm.Account',
  table: 'crm_accounts',
  tenant: true,
  softDelete: true,
  fields: {
    id: f.id(),
    code: f.string({ max: 20 }).unique(),
    name: f.string({ min: 1, max: 100, compare: 'ci_ai' }).index().searchable(),
    email: f.email().optional().unique(),
    tier: f.oneOf(['basic', 'gold', 'vip']).default('basic').index().aggregatable(),
    visits: f.int({ min: 0 }).default(0).index().aggregatable(),
    credit: f.decimal({ precision: 12, scale: 2 }).optional().aggregatable(),
    active: f.boolean().default(true),
    balance: f.money({ currency: 'VND' }).optional(),
    note: f.text({ max: 500 }).optional(),
    // Lines that are edited with the account and saved with it (MOD-09).
    notes: f.hasMany(() => AccountNote).inline(),
    contract: f.file({ accept: ['application/pdf'] }).optional(),
    logo: f.image().optional(),
    // Shown and required for an account that is not active (UI-11).
    reason: f
      .string({ max: 100 })
      .optional()
      .admin({ visibleWhen: { field: 'active', eq: false }, requiredWhen: { field: 'active', eq: false } }),
    since: f.date().optional(),
    number: f.sequence({ pattern: 'ACC-{seq:4}' }),
    status: f.state({
      initial: 'new',
      transitions: {
        open: { from: ['new'], to: 'open' },
        close: {
          from: ['open'],
          to: 'closed',
          permission: 'crm.account.close',
          input: z.object({ reason: z.string().check(z.minLength(3)) }),
        },
      },
    }),
    owner: f
      .belongsTo(() => Person)
      .optional()
      .aggregatable(),
  },
  permissions: {
    read: 'crm.account.read',
    create: 'crm.account.create',
    update: 'crm.account.update',
    delete: 'crm.account.delete',
    fields: {
      note: { read: 'crm.account.read-note', update: 'crm.account.edit-note' },
      visits: { read: 'crm.account.read-visits' },
    },
  },
  api: { list: true, get: true, create: true, update: true, delete: true },
  admin: { title: 'name', list: ['code', 'name', 'owner', 'status'] },
});

/** A line of an account, with no routes of its own: it is edited inside the account (MOD-09). */
export const AccountNote: EntityDef<'crm.AccountNote'> = defineEntity({
  name: 'crm.AccountNote',
  table: 'crm_account_notes',
  tenant: true,
  fields: {
    id: f.id(),
    account: f.belongsTo(() => Account).index(),
    text: f.string({ min: 1, max: 50 }),
    position: f.int({ min: 0 }).default(0),
  },
});

/** No soft delete, and a delete route: a row is removed. */
export const Note: EntityDef<'crm.Note'> = defineEntity({
  name: 'crm.Note',
  table: 'crm_notes',
  api: { list: true, get: true, update: true, delete: true },
  fields: { id: f.id(), text: f.string({ max: 100 }) },
});

/** An entity with no `api`: it has no routes. */
export const Hidden: EntityDef<'crm.Hidden'> = defineEntity({
  name: 'crm.Hidden',
  table: 'crm_hidden',
  fields: { id: f.id(), text: f.string({ max: 10 }) },
});

export const USER: Principal = { id: '0190f6b2-7c4e-7000-8000-0000000000b1', kind: 'user', via: 'token' };

export interface EntityApp {
  readonly server: HttpServer;
  readonly db: Database;
  readonly logger: MemoryLogger;
  readonly schemas: readonly OrmSchema[];
  readonly queries: string[];
  /** The permissions that the authorizer was asked about. */
  readonly asked: string[];
}

/**
 * An authorizer that allows everything but the permissions in `denied`, which a test may change between two requests. It answers for
 * the rows and the fields of the account as the ability of `@bieberkit/auth` does, so the masks of its fields hold (AUTHZ-03).
 */
export function authorizerWithout(denied: ReadonlySet<string>): Authorizer {
  const open = (kind: 'read' | 'update'): ReadonlySet<string> =>
    new Set(
      Object.keys(Account.fields).filter((name) => {
        const mask = Account.permissions.fields?.[name]?.[kind];
        return mask === undefined || !denied.has(mask);
      }),
    );
  return {
    can: async (_principal, permission) => !denied.has(permission),
    access: async (_principal, entity, action) =>
      entity !== Account.name
        ? { allowed: true }
        : action === 'read'
          ? { allowed: !denied.has('crm.account.read'), readable: open('read') }
          : { allowed: true, writable: open('update') },
  };
}

/** A server whose user may do everything, over a fresh in-memory SQLite database that holds the sample entities. */
export async function entityApp(
  options: HttpServerOptions = {},
  env?: HttpEnv,
  extra: readonly EntityDef<string>[] = [],
  bulk?: BulkQueue,
): Promise<EntityApp> {
  const schemas = compileEntities([Person, Account, AccountNote, Note, Hidden, ...extra]);
  const queries: string[] = [];
  const db = await createDatabase(
    { DB_CONNECTION: 'sqlite', DATABASE_URL: ':memory:', DATABASE_READ_URLS: [], DB_POOL_MAX: 1 },
    { entities: schemas, queryLog: (sql) => void queries.push(sql) },
  );
  await db.orm.schema.create();
  const asked: string[] = [];
  const { server, logger } = testServer(
    {
      authenticator: { authenticate: async () => USER },
      tenantResolver: { resolve: async () => TENANT },
      authorizer: { can: async (_principal, permission) => (asked.push(permission), true) },
      ...options,
    },
    env,
  );
  registerEntityRoutes(server, schemas, { db, ...(bulk === undefined ? {} : { bulk }) });
  return {
    server,
    db,
    logger,
    schemas,
    queries,
    asked,
  };
}
