/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/services/webhooks.ts
 * @description The webhooks service: endpoints with a secret that is shown once, the match of an event to endpoints, and the signed, recorded call of one delivery (WH-01, WH-02).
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

import { randomBytes } from 'node:crypto';
import type { SettingReader } from '@bieberkit/core';
import { isUuid, uuid7 } from '@bieberkit/data';
import { currentTenantId, recordAudit, runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { HttpError } from '@bieberkit/http';
import type { HttpFetch } from '@bieberkit/http';
import type { JobDef, Queue } from '@bieberkit/queue';
import { Delivery } from '../entities/delivery.ts';
import { Endpoint } from '../entities/endpoint.ts';
import { retentionDays } from '../settings/deliveries.ts';
import { isEventPattern, matchesEvent } from './patterns.ts';
import { classOf, read } from './records.ts';
import type { EntityManager, Row } from './records.ts';
import { MAX_ATTEMPTS } from './schedule.ts';
import { signBody } from './signature.ts';
import type {
  DeliveryInput,
  DeliveryPage,
  DeliveryView,
  EndpointChanges,
  EndpointPage,
  EndpointView,
  EndpointWithSecret,
  NewEndpoint,
  WebhookEvent,
  WebhooksService,
} from './types.ts';

const MAX_PATTERNS = 20;
const PAGE = 50;
const MAX_PAGE = 100;
/** How many rows of the log one transaction deletes. A delete by the time alone would lock the whole table on MySQL. */
const PRUNE_BATCH = 1000;

const invalid = (message: string, fix: string): never => {
  throw new HttpError('WEBHOOK_INVALID', 400, message, fix);
};

const notFound = (): never => {
  throw new HttpError(
    'WEBHOOK_ENDPOINT_NOT_FOUND',
    404,
    'The endpoint does not exist.',
    'Check the id of the endpoint.',
  );
};

/** `whsec_` and 32 random bytes (WH-01). */
export const newSecret = (): string => `whsec_${randomBytes(32).toString('base64url')}`;

const hostOf = (url: URL): string => url.hostname.toLowerCase().replace(/^\[|\]$/g, '');

/** The URL that an endpoint calls: https, or http to a host that the operator listed; no sign-in in it (WH-02). */
function checkedUrl(text: string, listed: ReadonlySet<string>): string {
  const url = URL.parse(text);
  if (url === null || text.length > 2000)
    return invalid('The URL is not valid.', 'Give an https URL of at most 2000 characters.');
  if (url.username !== '' || url.password !== '')
    return invalid('The URL carries a user name or a password.', 'Remove them; the signature identifies the sender.');
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && listed.has(hostOf(url))))
    return invalid(
      'Only an https URL is accepted.',
      'Use https, or list the host in WEBHOOKS_ALLOW_HOSTS to call it over http.',
    );
  return url.href;
}

function checkedEvents(events: readonly string[]): string[] {
  const unique = [...new Set(events.map((event) => event.trim()))];
  if (unique.length === 0 || unique.length > MAX_PATTERNS)
    return invalid(
      `An endpoint has 1 to ${String(MAX_PATTERNS)} event patterns.`,
      'List the events, or * for all of them.',
    );
  const bad = unique.find((event) => event.length > 200 || !isEventPattern(event));
  if (bad !== undefined)
    return invalid(
      `"${bad}" is not an event pattern.`,
      'Write * , a full name such as crm.deal.won, or a prefix such as crm.deal.*.',
    );
  return unique;
}

function checkedName(name: string): string {
  const trimmed = name.trim();
  if (trimmed === '' || trimmed.length > 100)
    return invalid('A name has 1 to 100 characters.', 'Give the endpoint a name.');
  return trimmed;
}

const patternsOf = (row: unknown): string[] => {
  const parsed: unknown = JSON.parse(String(read(row, 'events')));
  return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
};

const iso = (value: unknown): string => (value instanceof Date ? value.toISOString() : String(value));

function viewOf(row: unknown): EndpointView {
  return {
    id: String(read(row, 'id')),
    name: String(read(row, 'name')),
    url: String(read(row, 'url')),
    events: patternsOf(row),
    enabled: read(row, 'enabled') === true,
    createdAt: iso(read(row, 'createdAt')),
    updatedAt: iso(read(row, 'updatedAt')),
  };
}

function deliveryOf(row: unknown): DeliveryView {
  const code = read(row, 'statusCode');
  const error = read(row, 'error');
  return {
    id: String(read(row, 'id')),
    endpointId: String(read(row, 'endpointId')),
    eventId: String(read(row, 'eventId')),
    event: String(read(row, 'event')),
    attempt: Number(read(row, 'attempt')),
    status: String(read(row, 'status')),
    statusCode: typeof code === 'number' ? code : null,
    durationMs: Number(read(row, 'durationMs')),
    error: typeof error === 'string' ? error : null,
    createdAt: iso(read(row, 'createdAt')),
  };
}

const sizeOf = (limit: number): number => Math.min(Math.max(Math.trunc(limit), 1), MAX_PAGE);

/** The condition of the rows after a cursor, which is the id of the last row that was read. */
function after(cursor: string | undefined): Row {
  if (cursor === undefined) return {};
  if (!isUuid(cursor)) return invalid('The cursor is not valid.', 'Use the nextCursor of the last page.');
  return { id: { $lt: cursor } };
}

/** The page of `rows`, which were read with one row more than `size` to know whether there are more. */
function pageOf<T extends { readonly id: string }>(rows: readonly unknown[], size: number, view: (row: unknown) => T) {
  const data = rows.slice(0, size).map(view);
  return { data, pageSize: size, nextCursor: rows.length > size ? (data.at(-1)?.id ?? null) : null };
}

async function find(em: EntityManager, id: string): Promise<Row> {
  if (!isUuid(id)) return notFound();
  const row: unknown = await em.findOne(classOf(em, Endpoint.name), { id });
  return typeof row === 'object' && row !== null ? Object(row) : notFound();
}

const audit = (em: EntityManager, action: string, id: string, data: Row = {}): void =>
  recordAudit(em, { action, entity: Endpoint.name, recordId: id, data });

export interface WebhooksOptions {
  readonly db: Database;
  readonly queue: Queue;
  /** The call of the SSRF guard (WH-02). */
  readonly fetch: HttpFetch;
  /** Hosts that may be called over http, from `WEBHOOKS_ALLOW_HOSTS`. */
  readonly plainHosts: readonly string[];
  /** The job that makes the call, which the dispatch job queues. */
  readonly deliverJob: JobDef<DeliveryInput>;
  readonly settings: SettingReader;
}

export function createWebhooksService(options: WebhooksOptions): WebhooksService {
  const { db, queue, deliverJob } = options;
  const listed = new Set(options.plainHosts.map((host) => host.toLowerCase()));

  const endpointPage = (query: { limit?: number; cursor?: string } = {}): Promise<EndpointPage> =>
    runInUnitOfWork(db, async (em) => {
      const size = sizeOf(query.limit ?? MAX_PAGE);
      const rows = await em.find(classOf(em, Endpoint.name), after(query.cursor), {
        orderBy: { id: 'desc' },
        limit: size + 1,
      });
      return pageOf(rows, size, viewOf);
    });

  return {
    async create(input: NewEndpoint): Promise<EndpointWithSecret> {
      const name = checkedName(input.name);
      const url = checkedUrl(input.url, listed);
      const events = checkedEvents(input.events);
      const secret = newSecret();
      const view = await runInTransaction(db, async (em) => {
        const id = uuid7();
        // The class comes from the metadata; the columns are those of `Endpoint`.
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion
        const row: unknown = em.create(classOf(em, Endpoint.name), {
          id,
          name,
          url,
          events: JSON.stringify(events),
          secret,
          enabled: input.enabled ?? true,
        } as never);
        audit(em, 'webhooks.endpoint.created', id, { name, url, events });
        await em.flush();
        return viewOf(row);
      });
      return { ...view, secret };
    },

    endpoints: endpointPage,

    list: async () => (await endpointPage()).data,

    get: (id) => runInUnitOfWork(db, async (em) => viewOf(await find(em, id))),

    update: (id, changes: EndpointChanges) =>
      runInTransaction(db, async (em) => {
        const row = await find(em, id);
        const data: Row = {};
        if (changes.name !== undefined) data['name'] = row['name'] = checkedName(changes.name);
        if (changes.url !== undefined) data['url'] = row['url'] = checkedUrl(changes.url, listed);
        if (changes.events !== undefined) {
          const events = checkedEvents(changes.events);
          data['events'] = events;
          row['events'] = JSON.stringify(events);
        }
        if (changes.enabled !== undefined) data['enabled'] = row['enabled'] = changes.enabled;
        audit(em, 'webhooks.endpoint.updated', id, data);
        await em.flush();
        return viewOf(row);
      }),

    async rotateSecret(id): Promise<EndpointWithSecret> {
      const secret = newSecret();
      const view = await runInTransaction(db, async (em) => {
        const row = await find(em, id);
        row['secret'] = secret;
        audit(em, 'webhooks.endpoint.secret-rotated', id);
        await em.flush();
        return viewOf(row);
      });
      return { ...view, secret };
    },

    remove: (id) =>
      runInTransaction(db, async (em) => {
        const row = await find(em, id);
        audit(em, 'webhooks.endpoint.deleted', id, { name: row['name'] });
        em.remove(row);
        await em.flush();
      }),

    deliveries: (query) =>
      runInUnitOfWork(db, async (em): Promise<DeliveryPage> => {
        const size = sizeOf(query.limit ?? PAGE);
        if (query.endpointId !== undefined && !isUuid(query.endpointId)) return notFound();
        const rows = await em.find(
          classOf(em, Delivery.name),
          {
            ...(query.endpointId === undefined ? {} : { endpointId: query.endpointId }),
            ...after(query.cursor),
          },
          { orderBy: { id: 'desc' }, limit: size + 1 },
        );
        return pageOf(rows, size, deliveryOf);
      }),

    async dispatch(event: WebhookEvent): Promise<number> {
      // An event with no tenant has no endpoints: they belong to a tenant (DATA-09).
      if (currentTenantId() === undefined) return 0;
      const endpoints = await runInUnitOfWork(db, async (em) =>
        (await em.find(classOf(em, Endpoint.name), { enabled: true })).map((row) => ({
          id: String(read(row, 'id')),
          patterns: patternsOf(row),
        })),
      );
      const wanted = endpoints.filter((endpoint) => matchesEvent(endpoint.patterns, event.name));
      if (wanted.length === 0) return 0;
      const body = JSON.stringify({
        id: event.id,
        event: event.name,
        tenantId: event.tenantId ?? null,
        createdAt: event.createdAt,
        record: event.record,
        data: event.data,
      });
      for (const endpoint of wanted) {
        // The id is the same for the same event and endpoint, so a repeated dispatch makes no second delivery (Q-01).
        await queue.dispatch(
          deliverJob,
          { endpointId: endpoint.id, eventId: event.id, event: event.name, body },
          { jobId: `wh-${event.id}-${endpoint.id}` },
        );
      }
      return wanted.length;
    },

    async deliver(input, run): Promise<void> {
      // The endpoint is read now, so one that was deleted or switched off stops getting events, also for a job that waited.
      const target = await runInUnitOfWork(db, async (em) => {
        const row: unknown = isUuid(input.endpointId)
          ? await em.findOne(classOf(em, Endpoint.name), { id: input.endpointId })
          : null;
        return row === null
          ? undefined
          : {
              url: String(read(row, 'url')),
              secret: String(read(row, 'secret')),
              enabled: read(row, 'enabled') === true,
            };
      });
      if (target?.enabled !== true) return;
      const started = Date.now();
      let statusCode: number | undefined;
      let error: string | undefined;
      try {
        const response = await options.fetch.fetch(target.url, {
          method: 'POST',
          // A redirect is not followed: the endpoint that was approved is the one that is called.
          redirect: 'manual',
          headers: {
            'content-type': 'application/json',
            'user-agent': 'BieberKit-Webhooks',
            'x-bieberkit-event': input.event,
            'x-bieberkit-delivery': run.jobId,
            'x-bieberkit-signature': signBody({ secret: target.secret, body: input.body }),
          },
          body: input.body,
          ...(run.signal === undefined ? {} : { signal: run.signal }),
        });
        statusCode = response.status;
        await response.body?.cancel();
        if (statusCode < 200 || statusCode > 299) error = `The endpoint answered ${String(statusCode)}.`;
      } catch (caught) {
        error = (caught instanceof Error ? caught.message : String(caught)).slice(0, 500);
      }
      const succeeded = error === undefined;
      const status = succeeded ? 'success' : run.attempt >= MAX_ATTEMPTS ? 'dead' : 'failed';
      await runInTransaction(db, async (em) => {
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion
        em.create(classOf(em, Delivery.name), {
          id: uuid7(),
          endpointId: input.endpointId,
          eventId: input.eventId,
          event: input.event,
          attempt: run.attempt,
          status,
          statusCode: statusCode ?? null,
          durationMs: Date.now() - started,
          error: error ?? null,
        } as never);
        await em.flush();
      });
      if (!succeeded) {
        throw new HttpError(
          'WEBHOOK_DELIVERY_FAILED',
          502,
          error ?? 'The delivery failed.',
          'The endpoint is called again after a wait, until the last attempt.',
        );
      }
    },

    async prune(signal): Promise<number> {
      const before = new Date(Date.now() - (await options.settings.read(retentionDays)) * 86_400_000);
      return db.asSystem('webhooks: delete the deliveries past their retention', async () => {
        for (let deleted = 0; ;) {
          signal?.throwIfAborted();
          const batch = await runInTransaction(db, async (em) => {
            const cls = classOf(em, Delivery.name);
            const old: unknown[] = await em.find(
              cls,
              { createdAt: { $lt: before } },
              { orderBy: { id: 'asc' }, limit: PRUNE_BATCH },
            );
            if (old.length > 0) await em.nativeDelete(cls, { id: { $in: old.map((row) => String(read(row, 'id'))) } });
            return old.length;
          });
          deleted += batch;
          if (batch < PRUNE_BATCH) return deleted;
        }
      });
    },
  };
}
