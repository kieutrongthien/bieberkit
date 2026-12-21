/**
 * BieberKit
 *
 * @file        plugins/privacy/src/services/requests.ts
 * @description The data subject requests: made, moved along open, in progress, completed or rejected, with an access export and a deletion that anonymizes (PDP-03).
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

import type { SettingReader } from '@bieberkit/core';
import type { EntityDef } from '@bieberkit/data';
import {
  anonymizeRecord,
  afterCommit,
  recordAudit,
  runInTransaction,
  runInUnitOfWork,
  subjectWhere,
} from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { piiFields } from '@bieberkit/data/schema';
import { HttpError } from '@bieberkit/http';
import type { Queue } from '@bieberkit/queue';
import type { Storage } from '@bieberkit/storage';
import type { accessJob as AccessJob } from '../jobs/access.ts';
import { Request } from '../entities/request.ts';
import { dueDays } from '../settings/requests.ts';
import { activeHolds, isHeld } from './holds.ts';
import { classOf, read, tenantOf } from './records.ts';
import type { EntityManager } from './records.ts';
import type { AccessInput, NewRequest, RequestStatus, RequestsService, RequestView } from './types.ts';

const DAY = 86_400_000;
const FILE_TTL_MS = 60 * 60_000;

const notFound = (): never => {
  throw new HttpError('PRIVACY_REQUEST_NOT_FOUND', 404, 'The request does not exist.', 'Check the id of the request.');
};

const wrongState = (name: string, status: string, from: readonly RequestStatus[]): never => {
  throw new HttpError(
    'PRIVACY_REQUEST_STATE',
    409,
    `A request that is ${status} cannot ${name}.`,
    `${name} starts from ${from.join(' or ')}. Read the request again and check its status.`,
  );
};

interface Result {
  unmatched?: readonly string[];
  unreadable?: readonly string[];
  held?: readonly string[];
}

const resultOf = (row: object): Result => {
  const text = read(row, 'result');
  if (typeof text !== 'string') return {};
  const parsed: unknown = JSON.parse(text);
  return typeof parsed === 'object' && parsed !== null ? parsed : {};
};

const names = (value: unknown): readonly string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const iso = (value: unknown): string | null =>
  value instanceof Date || typeof value === 'string' || typeof value === 'number'
    ? new Date(value).toISOString()
    : null;

const find = async (em: EntityManager, id: string): Promise<object> => {
  const row = /^[0-9a-f-]{36}$/i.test(id) ? await em.findOne(classOf(em, Request.name), { id }) : null;
  return row ?? notFound();
};

/** Moves a request along. The audit entry names the move and never the subject. */
const move = (
  em: EntityManager,
  row: object,
  name: string,
  from: readonly RequestStatus[],
  to: RequestStatus,
): void => {
  const status = String(read(row, 'status'));
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  if (!from.includes(status as RequestStatus)) wrongState(name, status, from);
  Reflect.set(row, 'status', to);
  if (to === 'completed' || to === 'rejected') Reflect.set(row, 'completedAt', new Date());
  recordAudit(em, {
    action: `${Request.name}.${name}`,
    entity: Request.name,
    recordId: String(read(row, 'id')),
    data: { from: status, to },
  });
};

const setResult = (row: object, result: Result): void => {
  Reflect.set(row, 'result', JSON.stringify({ ...resultOf(row), ...result }));
};

export function createRequests(input: {
  readonly db: Database;
  readonly queue: Queue;
  readonly storage: Storage;
  readonly settings: SettingReader;
  readonly entities: readonly EntityDef<string>[];
  readonly accessJob: typeof AccessJob;
}): RequestsService {
  const { db, queue, storage, settings, entities, accessJob } = input;

  const viewOf = async (row: object): Promise<RequestView> => {
    const key = read(row, 'fileKey');
    const result = resultOf(row);
    return {
      id: String(read(row, 'id')),
      version: Number(read(row, 'version')),
      // The stored values are what the entity says they are.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      kind: read(row, 'kind') as RequestView['kind'],
      subject: String(read(row, 'subject')),
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      status: read(row, 'status') as RequestStatus,
      dueAt: iso(read(row, 'dueAt')) ?? '',
      completedAt: iso(read(row, 'completedAt')),
      note: typeof read(row, 'note') === 'string' ? String(read(row, 'note')) : null,
      file: typeof key === 'string' ? await storage.tenant.signedUrl(key, { ttlMs: FILE_TTL_MS }) : null,
      unmatched: names(result.unmatched),
      unreadable: names(result.unreadable),
      held: names(result.held),
      createdAt: iso(read(row, 'createdAt')) ?? '',
      updatedAt: iso(read(row, 'updatedAt')) ?? '',
    };
  };

  /** The rows of a person in every entity with a subject field. A row under a legal hold is left as it is and named. */
  async function anonymizeSubject(em: EntityManager, subject: string): Promise<string[]> {
    const holds = await activeHolds(em);
    const held: string[] = [];
    for (const entity of entities) {
      if (entity.subjectField === undefined) continue;
      for (const row of await em.find(classOf(em, entity.name), subjectWhere(entity, subject))) {
        const id = String(read(row, 'id'));
        if (isHeld(holds, { entity: entity.name, id, tenant: tenantOf(row) })) held.push(id);
        else anonymizeRecord(em, entity, row);
      }
    }
    return held;
  }

  return {
    list: () =>
      runInUnitOfWork(db, async (em) => {
        const rows = await em.find(classOf(em, Request.name), {}, { orderBy: { id: 'desc' }, limit: 200 });
        return Promise.all(rows.map(viewOf));
      }),

    get: (id) => runInUnitOfWork(db, async (em) => viewOf(await find(em, id))),

    async create(request: NewRequest, access) {
      const days = await settings.read(dueDays);
      return runInTransaction(db, async (em) => {
        const row = em.create(classOf(em, Request.name), {
          kind: request.kind,
          subject: request.subject.trim(),
          status: 'open',
          dueAt: new Date(Date.now() + days * DAY),
        });
        await em.flush();
        const id = String(read(row, 'id'));
        recordAudit(em, {
          action: `${Request.name}.create`,
          entity: Request.name,
          recordId: id,
          data: { kind: request.kind, subject: request.subject },
          piiOf: Request,
        });
        await em.flush();
        // An access export starts when the request is committed, and never inside the transaction (MOD-16).
        if (request.kind === 'access')
          afterCommit(async () => {
            await queue.dispatch(accessJob, { id, ...access }, { jobId: `privacy-access-${id}` });
          });
        return viewOf(row);
      });
    },

    start: (id) =>
      runInTransaction(db, async (em) => {
        const row = await find(em, id);
        move(em, row, 'start', ['open'], 'in_progress');
        await em.flush();
        return viewOf(row);
      }),

    complete: (id) =>
      runInTransaction(db, async (em) => {
        const row = await find(em, id);
        move(em, row, 'complete', ['in_progress'], 'completed');
        // A deletion changes the data in the same transaction that completes it, so a request is never completed with the data left.
        if (read(row, 'kind') === 'deletion')
          setResult(row, { held: await anonymizeSubject(em, String(read(row, 'subject'))) });
        await em.flush();
        return viewOf(row);
      }),

    reject: (id, note) =>
      runInTransaction(db, async (em) => {
        const row = await find(em, id);
        move(em, row, 'reject', ['open', 'in_progress'], 'rejected');
        Reflect.set(row, 'note', note);
        await em.flush();
        return viewOf(row);
      }),

    async runAccess(job: AccessInput) {
      // The rows are read as the person who asked, in their tenant, with the fields that they may read (IO-05).
      const gathered = await runInUnitOfWork(db, async (em) => {
        const row = await find(em, job.id);
        if (!['open', 'in_progress'].includes(String(read(row, 'status')))) return undefined;
        const subject = String(read(row, 'subject'));
        const out: object[] = [];
        for (const { entity: name, fields } of job.readable) {
          const entity = entities.find((candidate) => candidate.name === name);
          if (entity === undefined) continue;
          for (const found of await em.find(classOf(em, name), subjectWhere(entity, subject))) {
            out.push({
              entity: name,
              id: String(read(found, 'id')),
              fields: Object.fromEntries(fields.map((field) => [field, read(found, field) ?? null])),
            });
          }
        }
        return { subject, records: out };
      });
      if (gathered === undefined) return;
      const key = `privacy/requests/${job.id}.json`;
      await storage.tenant.put(key, JSON.stringify(gathered, null, 2), { visibility: 'private' });
      const unmatched = entities
        .filter((entity) => entity.subjectField === undefined && piiFields([entity]).length > 0)
        .map((entity) => entity.name)
        .filter((name) => name !== Request.name);
      await runInTransaction(db, async (em) => {
        const row = await find(em, job.id);
        if (read(row, 'status') === 'open') move(em, row, 'start', ['open'], 'in_progress');
        if (read(row, 'status') !== 'in_progress') return;
        move(em, row, 'complete', ['in_progress'], 'completed');
        Reflect.set(row, 'fileKey', key);
        setResult(row, { unmatched, unreadable: job.unreadable });
        await em.flush();
      });
    },
  };
}
