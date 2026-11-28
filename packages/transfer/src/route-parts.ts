/**
 * BieberKit
 *
 * @file        packages/transfer/src/route-parts.ts
 * @description What the routes of exports and imports share: who asks, whose transfer it is, and what a key of fewer rights may reach (IO-05).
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

import { isUuid } from '@bieberkit/data';
import { runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import type { Principal, RouteContext } from '@bieberkit/http';
import { principalOf } from './engine.ts';
import { transferNotFound, unauthenticated } from './errors.ts';
import { Transfer } from './tables.ts';
import type { TransferRow } from './tables.ts';

export const TRANSFERS_PATH = '/api/v1/transfers';

export const LINK_MS: number = 5 * 60_000;

export const text = { type: 'string' } as const;
export const isOpen = { type: 'object', additionalProperties: true } as const;
export const byId = {
  type: 'object',
  properties: { id: { type: 'string', maxLength: 64 } },
  required: ['id'],
} as const;

/**
 * The routes name no permission, because it is that of the kind of data that is asked for: each handler asks for a principal and
 * then asks the authorizer. The sign in rules and the check of the origin run for them as for every route.
 */
export function principalIn(context: RouteContext): Principal {
  if (context.principal === undefined) throw unauthenticated();
  return context.principal;
}

/** What the transfers of the caller are matched by: the person and the tenant that asked, within their time. */
export const ownedBy = (principal: Principal, tenantId: string | undefined): Record<string, unknown> => ({
  userId: principal.id,
  tenant: tenantId ?? null,
  expiresAt: { $gt: new Date() },
});

/** The transfer of the caller that the address names. For anyone else there is none (404). */
export async function ownTransfer(db: Database, context: RouteContext): Promise<TransferRow> {
  const principal = principalIn(context);
  const id = String(context.params['id']);
  const row = isUuid(id)
    ? await runInUnitOfWork(db, (em) => em.findOne(Transfer, { id, ...ownedBy(principal, context.tenantId) }))
    : null;
  if (row === null) throw transferNotFound();
  return row;
}

/**
 * A caller with a key reaches what a key with no more permissions asked for: a key does not read, or go on with, what its person
 * did with the rights of their roles.
 */
export function hasRightsOf(row: Pick<TransferRow, 'principal'>, principal: Principal): boolean {
  if (principal.grants === undefined) return true;
  const held = new Set(principal.grants);
  const { grants } = principalOf(row);
  return grants !== undefined && grants.every((grant) => held.has(grant));
}

/** What a job reads of the person who asked, and no session: a session id is a credential in spirit. */
export function keptPrincipal(principal: Principal): string {
  const { id, kind, mfa, grants, tenantId } = principal;
  return JSON.stringify({ id, kind, mfa, grants, tenantId });
}
