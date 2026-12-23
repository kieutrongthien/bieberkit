/**
 * BieberKit
 *
 * @file        packages/documents/src/routes.ts
 * @description The routes of the documents: what the caller may print, the request for a PDF, the state of a render with its signed link, and its removal (DOC-02, DOC-03, DOC-06).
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
import { recordAudit, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { defineRoute } from '@bieberkit/http';
import type { Principal, RouteContext, RouteDef } from '@bieberkit/http';
import { inTenant, keptPrincipal, principalOf, readRecord, storageOf } from './asker.ts';
import { fileNameOf, limitOf, MOST_PENDING, removeRender, requestRender } from './engine.ts';
import type { EngineOptions, Limit } from './engine.ts';
import { documentForbidden, documentNotFound, tooManyRenders, unauthenticated, unknownDocument } from './errors.ts';
import { DEFAULT_RETENTION_HOURS } from './settings.ts';
import { Render } from './tables.ts';
import type { RenderRow } from './tables.ts';

export const DOCUMENTS_PATH = '/api/v1/documents';
/** How long a link to a PDF lives. */
export const LINK_MS: number = 5 * 60_000;
const HOUR_MS = 3_600_000;
const LANGUAGE = '^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$';

export interface RouteOptions extends EngineOptions {
  readonly retentionHours?: Limit;
}

const text = { type: 'string' } as const;

const view = {
  type: 'object',
  properties: {
    id: text,
    document: text,
    recordId: text,
    state: text,
    createdAt: text,
    finishedAt: text,
    expiresAt: text,
    file: {
      type: 'object',
      properties: { url: text, name: text, expiresAt: text },
      required: ['url', 'name', 'expiresAt'],
    },
    error: { type: 'object', properties: { code: text }, required: ['code'] },
  },
  required: ['id', 'document', 'recordId', 'state', 'createdAt', 'expiresAt'],
} as const;

const viewOf = (row: RenderRow): Record<string, unknown> => ({
  id: row.id,
  document: row.document,
  recordId: row.recordId,
  state: row.state,
  createdAt: row.createdAt.toISOString(),
  ...(row.finishedAt == null ? {} : { finishedAt: row.finishedAt.toISOString() }),
  expiresAt: row.expiresAt.toISOString(),
  ...(row.errorCode == null ? {} : { error: { code: row.errorCode } }),
});

/** The routes name no permission, because it is that of the document that is asked for: each handler asks for it. */
function principalIn(context: RouteContext): Principal {
  if (context.principal === undefined) throw unauthenticated();
  return context.principal;
}

/** What the renders of the caller are matched by: the person and the tenant that asked, within their time. */
const ownedBy = (principal: Principal, tenantId: string | undefined): Record<string, unknown> => ({
  userId: principal.id,
  tenant: tenantId ?? null,
  expiresAt: { $gt: new Date() },
});

/** The render of the caller that the address names. For anyone else there is none (404). */
async function ownRender(db: Database, context: RouteContext): Promise<RenderRow> {
  const principal = principalIn(context);
  const id = String(context.params['id']);
  const row = isUuid(id)
    ? await runInUnitOfWork(db, (em) => em.findOne(Render, { id, ...ownedBy(principal, context.tenantId) }))
    : null;
  if (row === null) throw documentNotFound();
  return row;
}

/**
 * A caller with a key reaches what a key with no more permissions asked for: a key does not read what its person printed with the
 * rights of their roles.
 */
function hasRightsOf(row: Pick<RenderRow, 'principal'>, principal: Principal): boolean {
  if (principal.grants === undefined) return true;
  const held = new Set(principal.grants);
  const { grants } = principalOf(row);
  return grants !== undefined && grants.every((grant) => held.has(grant));
}

/** Whether the status of a refusal of the get route means that the record is not there for the caller. */
const isAbsent = (error: unknown): boolean => {
  const status: unknown = typeof error === 'object' && error !== null ? Reflect.get(error, 'status') : undefined;
  return status === 401 || status === 403 || status === 404;
};

export function documentRoutes(options: RouteOptions): RouteDef[] {
  const { db, definitions, gets } = options;

  const definitionsRoute = defineRoute({
    method: 'GET',
    url: `${DOCUMENTS_PATH}/definitions`,
    public: true,
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: { name: text, entity: text, label: { type: 'object', additionalProperties: true } },
                required: ['name', 'entity', 'label'],
              },
            },
          },
          required: ['data'],
        },
      },
    },
    handler: async (context) => {
      principalIn(context);
      const data: Record<string, unknown>[] = [];
      for (const def of definitions.values()) {
        if (!(await context.can(def.permission))) continue;
        if (!(await context.access(def.entity, 'read')).allowed) continue;
        data.push({ name: def.name, entity: def.entity, label: def.label });
      }
      return { data };
    },
  });

  const create = defineRoute({
    method: 'POST',
    url: `${DOCUMENTS_PATH}/:name/:id`,
    public: true,
    schema: {
      params: {
        type: 'object',
        properties: { name: { type: 'string', maxLength: 200 }, id: { type: 'string', maxLength: 64 } },
        required: ['name', 'id'],
      },
      body: {
        type: 'object',
        properties: { language: { type: 'string', pattern: LANGUAGE, maxLength: 20 } },
        additionalProperties: false,
      },
      response: {
        202: {
          type: 'object',
          properties: { data: { type: 'object', properties: { id: text }, required: ['id'] } },
          required: ['data'],
        },
      },
    },
    handler: async (context) => {
      const principal = principalIn(context);
      const name = String(context.params['name']);
      const def = definitions.get(name);
      if (def === undefined) throw unknownDocument(name);
      if (!(await context.can(def.permission))) throw documentForbidden();
      const recordId = String(context.params['id']);
      const get = gets.get(def.entity);
      if (!isUuid(recordId) || get === undefined) throw documentNotFound();
      // The record is read as the caller reads it: one that they do not reach is not there (404), whatever the reason.
      try {
        await readRecord(get, recordId, context);
      } catch (error) {
        throw isAbsent(error) ? documentNotFound() : error;
      }
      const pending = await runInUnitOfWork(db, (em) =>
        em.count(Render, { ...ownedBy(principal, context.tenantId), state: 'rendering' }),
      );
      if (pending >= MOST_PENDING) throw tooManyRenders(MOST_PENDING);
      const asked: unknown = Reflect.get(Object(context.body), 'language');
      const retention = (await limitOf(options.retentionHours, DEFAULT_RETENTION_HOURS)) * HOUR_MS;
      const now = new Date();
      const id = await requestRender(db, {
        tenant: context.tenantId ?? null,
        userId: principal.id,
        document: def.name,
        recordId,
        language: typeof asked === 'string' ? asked : 'en',
        principal: keptPrincipal(principal),
        createdAt: now,
        expiresAt: new Date(now.getTime() + retention),
      });
      context.status(202);
      return { data: { id } };
    },
  });

  const one = defineRoute({
    method: 'GET',
    url: `${DOCUMENTS_PATH}/renders/:id`,
    public: true,
    schema: {
      params: { type: 'object', properties: { id: { type: 'string', maxLength: 64 } }, required: ['id'] },
      response: { 200: { type: 'object', properties: { data: view }, required: ['data'] } },
    },
    handler: async (context) => {
      const row = await ownRender(db, context);
      if (row.state !== 'done' || row.filePath == null) return { data: viewOf(row) };
      // The link is given only while the caller may still print the document and reach the record.
      const def = definitions.get(row.document);
      const get = def === undefined ? undefined : gets.get(def.entity);
      if (def === undefined || get === undefined || !hasRightsOf(row, principalIn(context))) throw documentForbidden();
      if (!(await context.can(def.permission))) throw documentForbidden();
      try {
        await readRecord(get, row.recordId, context);
      } catch (error) {
        throw isAbsent(error) ? documentForbidden() : error;
      }
      const path = row.filePath;
      const name = fileNameOf(row.document, row.createdAt);
      const url = await inTenant(row.tenant, () =>
        storageOf(context.services.storage, row.tenant).signedUrl(path, { ttlMs: LINK_MS, download: name }),
      );
      await runInUnitOfWork(db, async (em) => {
        recordAudit(em, {
          action: 'documents.link',
          entity: def.entity,
          recordId: row.recordId,
          data: { document: row.document, render: row.id },
        });
        await em.flush();
      });
      return {
        data: { ...viewOf(row), file: { url, name, expiresAt: new Date(Date.now() + LINK_MS).toISOString() } },
      };
    },
  });

  const remove = defineRoute({
    method: 'DELETE',
    url: `${DOCUMENTS_PATH}/renders/:id`,
    public: true,
    schema: {
      params: { type: 'object', properties: { id: { type: 'string', maxLength: 64 } }, required: ['id'] },
      response: { 204: { type: 'null' } },
    },
    handler: async (context) => {
      const row = await ownRender(db, context);
      await removeRender({ db, storage: context.services.storage }, row);
      context.status(204);
      return undefined;
    },
  });

  // The admin asks for the list on every form, so a project with no document answers it, with none, and has no other route.
  return definitions.size === 0 ? [definitionsRoute] : [definitionsRoute, create, one, remove];
}
