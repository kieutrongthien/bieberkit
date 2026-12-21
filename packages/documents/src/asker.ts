/**
 * BieberKit
 *
 * @file        packages/documents/src/asker.ts
 * @description The person who asked for a render, as a job sees them: their principal as it was kept, their tenant and the rights that the authorizer gives them now (DOC-04, IO-05).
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

import { randomUUID } from 'node:crypto';
import * as z from 'zod/mini';
import { requestContext } from '@bieberkit/core';
import type { ServiceRegistry } from '@bieberkit/core';
import { runAsTenant } from '@bieberkit/data/orm';
import { authorizationFor } from '@bieberkit/http';
import type { Authorizer, Principal, RequestInfo, RouteContext, RouteDef } from '@bieberkit/http';
import type { JobContext } from '@bieberkit/queue';
import type { Storage } from '@bieberkit/storage';
import { documentNotFound } from './errors.ts';
import type { RenderRow } from './tables.ts';

/** Who asked, and what the authorizer answers about them. In the job it is made again, so a right taken away while it waited counts. */
export type AskerContext = Pick<
  RouteContext,
  'principal' | 'tenantId' | 'requestId' | 'log' | 'services' | 'can' | 'access' | 'allows'
>;

/** What a job reads of the person who asked, and no session: a session id is a credential in spirit. */
export function keptPrincipal(principal: Principal): string {
  const { id, kind, mfa, grants, tenantId } = principal;
  return JSON.stringify({ id, kind, mfa, grants, tenantId });
}

const stored = z.object({
  id: z.string(),
  kind: z.enum(['user', 'apiKey', 'service']),
  mfa: z.optional(z.boolean()),
  grants: z.optional(z.array(z.string())),
  tenantId: z.optional(z.string()),
});

export function principalOf(row: Pick<RenderRow, 'principal'>): Principal {
  const { id, kind, mfa, grants, tenantId } = stored.parse(JSON.parse(row.principal));
  return {
    id,
    kind,
    ...(mfa === undefined ? {} : { mfa }),
    ...(grants === undefined ? {} : { grants }),
    ...(tenantId === undefined ? {} : { tenantId }),
  };
}

/** Runs in the folder and the rows of the tenant of a render. */
export function inTenant<T>(tenant: string | null | undefined, fn: () => T): T {
  return tenant === null || tenant === undefined ? fn() : runAsTenant(tenant, fn);
}

export const storageOf = (storage: Storage, tenant: string | null | undefined): Storage =>
  tenant === null || tenant === undefined ? storage : storage.tenant;

export function contextFor(
  options: { readonly authorizer?: Authorizer | undefined; readonly services: () => ServiceRegistry },
  row: Pick<RenderRow, 'principal' | 'tenant'>,
  job: Pick<JobContext, 'requestId' | 'log'>,
): AskerContext {
  const principal = principalOf(row);
  const info: RequestInfo = { method: 'POST', path: '/api/v1/documents', headers: {}, ip: '127.0.0.1' };
  return {
    principal,
    tenantId: row.tenant ?? undefined,
    requestId: job.requestId,
    log: job.log,
    services: options.services(),
    ...authorizationFor(options.authorizer, principal, info),
  };
}

/** Runs `fn` as the person who asked, in their tenant, with a request id of its own: the authorizer keeps what it read for one request. */
export function asAsker<T>(
  row: Pick<RenderRow, 'userId' | 'tenant'>,
  fn: (requestId: string) => Promise<T>,
): Promise<T> {
  const requestId = `document-${randomUUID()}`;
  return requestContext.run(
    { requestId, userId: row.userId, ...(row.tenant == null ? {} : { tenantId: row.tenant }) },
    () => inTenant(row.tenant, () => fn(requestId)),
  );
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The record as the person may read it: the get route of its entity is called with their rights, so the tenant, the rows, the fields
 * that they may read and the audit of a read of personal data are those of the API. A refusal of the route is thrown as it is.
 */
export async function readRecord(
  get: RouteDef,
  id: string,
  context: AskerContext,
): Promise<Readonly<Record<string, unknown>>> {
  const answer: unknown = await get.handler({
    ...context,
    params: { id },
    query: {},
    body: undefined,
    headers: {},
    traceId: '0'.repeat(32),
    status: () => undefined,
    header: () => undefined,
  });
  const data = isRecord(answer) ? answer['data'] : undefined;
  if (!isRecord(data)) throw documentNotFound();
  return data;
}
