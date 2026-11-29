/**
 * BieberKit
 *
 * @file        plugins/users/src/routes/shared.ts
 * @description What the routes of the users share: the schemas of a user and how the user service and the caller are read from a request.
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

import type { JsonSchema } from '@bieberkit/data/schema';
import { AuthUserRole, createUserService, manageScope, NIL_TENANT } from '@bieberkit/auth';
import { inviteTtlDays } from '../settings/invitations.ts';
import type { UserService } from '@bieberkit/auth';
import { runInUnitOfWork } from '@bieberkit/data/orm';
import { HttpError } from '@bieberkit/http';
import type { RouteContext } from '@bieberkit/http';

/** A schema of an object whose parts another schema takes over. */
export type ObjectSchema = {
  readonly type: 'object';
  readonly properties: Readonly<Record<string, JsonSchema>>;
  readonly required: readonly string[];
};

export const BASE = '/api/v1/users/users';

const DAY = 86_400;

export const uuid = { type: 'string', format: 'uuid' } as const;

export const byId: JsonSchema = { type: 'object', properties: { id: uuid }, required: ['id'] };

export const role = {
  type: 'object',
  properties: { id: { type: 'string' }, name: { type: 'string' } },
  required: ['id', 'name'],
} as const;

export const record: Readonly<Record<string, JsonSchema>> = {
  id: { type: 'string' },
  name: { type: 'string' },
  email: { type: 'string' },
  emailVerified: { type: 'boolean' },
  status: { type: 'string', enum: ['active', 'disabled', 'invited'] },
  source: { type: 'string' },
  roles: { type: 'array', items: role },
  mfaEnabled: { type: 'boolean' },
  lastSignInAt: { type: ['string', 'null'] },
  createdAt: { type: 'string' },
};

export const required = [
  'id',
  'name',
  'email',
  'emailVerified',
  'status',
  'source',
  'roles',
  'mfaEnabled',
  'lastSignInAt',
  'createdAt',
] as const;

export const groupsSchema = {
  type: 'array',
  items: { type: 'string', minLength: 1, maxLength: 120 },
  maxItems: 50,
} as const;

export const detail: ObjectSchema = {
  type: 'object',
  properties: { ...record, activeSessions: { type: 'integer' }, groups: groupsSchema },
  required: [...required, 'activeSessions', 'groups'],
};

export const none = { type: 'null' } as const;

export const field = (value: unknown, name: string): unknown => Reflect.get(Object(value), name);

const services = new WeakMap<object, { readonly days: number; readonly users: UserService }>();

/**
 * One service for each auth instance, so that its requests share it. The life of an invitation, which an administrator may
 * change while the server runs (SET-05), is part of the service: a new one makes a new service. The rate counters are in the
 * database, so they hold across them.
 */
export async function usersOf(ctx: Pick<RouteContext, 'services'>): Promise<UserService> {
  const { auth, database, settingReader } = ctx.services;
  const days = await settingReader.read(inviteTtlDays);
  const found = services.get(auth);
  if (found?.days === days) return found.users;
  const users = createUserService({ db: database, auth, inviteTtlSeconds: days * DAY });
  services.set(auth, { days, users });
  return users;
}

export const actorOf = (ctx: RouteContext): string | null => ctx.principal?.id ?? null;

export const tenantOf = (ctx: Pick<RouteContext, 'tenantId'>): { tenantId?: string } =>
  ctx.tenantId === undefined ? {} : { tenantId: ctx.tenantId };

export const idOf = (ctx: RouteContext): string => String(ctx.params['id']);

/**
 * The tenant, and the groups that limit the caller when a role of theirs was given for some groups only (ROL-09). The same lookup
 * that every by-id route does first, so a user outside the groups is `USERS_NOT_FOUND`.
 */
export async function lookupOf(
  ctx: Pick<RouteContext, 'principal' | 'tenantId' | 'services'>,
): Promise<{ tenantId?: string; groupIds?: readonly string[] }> {
  const principal = ctx.principal;
  const groupIds =
    principal?.kind === 'user'
      ? await manageScope(ctx.services.database, { userId: principal.id, prefix: 'users.', tenantId: ctx.tenantId })
      : undefined;
  return { ...tenantOf(ctx), ...(groupIds === undefined ? {} : { groupIds }) };
}

/** The tenant that the request names; none for a request of the whole system. */
export const namedTenantOf = (ctx: RouteContext): string | undefined => {
  const tenant = ctx.tenantId?.toLowerCase();
  return tenant === NIL_TENANT ? undefined : tenant;
};

/**
 * What every route that changes an account does first: the person is looked up as by every by-id route, and in a tenant the account
 * must be of that tenant alone. An account is one for the whole system, so a change from one tenant would reach the others, such as
 * a new email followed by a password reset (DATA-19, ADR 0042).
 */
export async function ownAccountOf(ctx: RouteContext): Promise<{ tenantId?: string; groupIds?: readonly string[] }> {
  const lookup = await lookupOf(ctx);
  await (await usersOf(ctx)).get(idOf(ctx), lookup);
  const tenant = namedTenantOf(ctx);
  if (tenant === undefined) return lookup;
  const elsewhere = await runInUnitOfWork(ctx.services.database, (em) =>
    em.count(AuthUserRole, { userId: idOf(ctx).toLowerCase(), tenant: { $ne: tenant } }),
  );
  if (elsewhere > 0) {
    throw new HttpError(
      'USERS_SHARED_ACCOUNT',
      403,
      'This account has roles outside this tenant.',
      'Ask an administrator of the whole system to change it, or take the role of this tenant from the person.',
    );
  }
  return lookup;
}

/** Whether the caller may change a user that a provider manages (IDN-02). */
export const overridesExternal = (ctx: RouteContext): Promise<boolean> => ctx.can('users.override-external');
