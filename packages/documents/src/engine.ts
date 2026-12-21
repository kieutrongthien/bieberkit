/**
 * BieberKit
 *
 * @file        packages/documents/src/engine.ts
 * @description The work of a render: the request, the job that runs as the person who asked, the file that it keeps and the prune that removes it (DOC-03 to DOC-08).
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
import type { ServiceRegistry } from '@bieberkit/core';
import { emitEvent, recordAudit, runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import type { Authorizer, Principal, RouteDef } from '@bieberkit/http';
import { defineJob } from '@bieberkit/queue';
import type { JobContext, JobDef } from '@bieberkit/queue';
import type { Storage } from '@bieberkit/storage';
import { asAsker, contextFor, inTenant, readRecord, storageOf } from './asker.ts';
import type { DocumentRenderer } from './contract.ts';
import type { DocumentDef } from './define.ts';
import { DEFAULT_RETENTION_HOURS } from './settings.ts';
import { Render } from './tables.ts';
import type { RenderRow } from './tables.ts';

export const RENDER_JOB = 'documents.render';
export const PRUNE_JOB = 'documents.prune';
export const RENDER_REQUESTED = 'documents.render.requested';

export const ATTEMPTS: number = 3;
/** The most renders of one person that are not done. */
export const MOST_PENDING: number = 5;
/** The largest PDF. */
export const MAX_FILE_BYTES: number = 20 * 1024 * 1024;
const PAGE = 100;

/** A limit as a number, or as one that is asked at each use, such as a setting that an administrator may change (SET-05). */
export type Limit = number | (() => Promise<number>);

export const limitOf = (limit: Limit | undefined, fallback: number): Promise<number> =>
  typeof limit === 'function' ? limit() : Promise.resolve(limit ?? fallback);

export interface EngineOptions {
  readonly db: Database;
  readonly authorizer?: Authorizer | undefined;
  readonly definitions: ReadonlyMap<string, DocumentDef>;
  /** The get route of each entity that a document prints, by the name of the entity. */
  readonly gets: ReadonlyMap<string, RouteDef>;
  readonly renderer: DocumentRenderer;
  /** The services of the process, read when a job runs: the modules have booted then. */
  readonly services: () => ServiceRegistry;
  /** Whether the account of a principal is still open. A role stays on an account that is disabled. */
  readonly active?: (principal: Principal) => Promise<boolean>;
  readonly retentionHours?: Limit;
}

/** Ends a render for a reason that trying again would not change. */
export class Stop extends Error {
  readonly code: string;
  constructor(code: string) {
    super(`The render ended: ${code}.`);
    this.code = code;
  }
}

/** Why a render ends, or `undefined` for a failure that another try may pass. */
export function endOf(error: unknown): string | undefined {
  if (error instanceof Stop) return error.code;
  const status: unknown = typeof error === 'object' && error !== null ? Reflect.get(error, 'status') : undefined;
  if (status === 401 || status === 403) return 'DOCUMENT_FORBIDDEN';
  if (status === 404) return 'DOCUMENT_NOT_FOUND';
  const code: unknown = typeof error === 'object' && error !== null ? Reflect.get(error, 'code') : undefined;
  return typeof code === 'string' && code.startsWith('DOCUMENT_') ? code : undefined;
}

/** The name that the person saves the file under: the document and the day. */
export const fileNameOf = (document: string, at: Date): string =>
  `${document.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}-${at.toISOString().slice(0, 10)}.pdf`;

export type NewRender = Pick<
  RenderRow,
  'tenant' | 'userId' | 'document' | 'recordId' | 'language' | 'principal' | 'createdAt' | 'expiresAt'
>;

/** Keeps a request for a render and queues it: after the commit, through the outbox (Q-06, MOD-16). */
export async function requestRender(db: Database, input: NewRender): Promise<string> {
  return runInTransaction(db, async (em) => {
    const row = em.create(Render, { ...input, state: 'rendering' });
    await em.flush();
    emitEvent(em, { name: RENDER_REQUESTED, payload: { id: row.id } });
    return row.id;
  });
}

async function end(db: Database, id: string, code: string): Promise<void> {
  await runInUnitOfWork(db, async (em) => {
    await em.nativeUpdate(Render, { id }, { state: 'failed', errorCode: code, finishedAt: new Date() });
  });
}

async function produce(options: EngineOptions, row: RenderRow, job: JobContext): Promise<void> {
  const { db } = options;
  const context = contextFor(options, row, job);
  const { principal } = context;
  if (principal === undefined) throw new Stop('DOCUMENT_FORBIDDEN');
  const def = options.definitions.get(row.document);
  const get = def === undefined ? undefined : options.gets.get(def.entity);
  if (def === undefined || get === undefined) throw new Stop('DOCUMENT_UNKNOWN');
  if (options.active !== undefined && !(await options.active(principal))) throw new Stop('DOCUMENT_FORBIDDEN');
  if (!(await context.can(def.permission))) throw new Stop('DOCUMENT_FORBIDDEN');
  const data = await readRecord(get, row.recordId, context);
  const bytes = await options.renderer.render({
    document: def.name,
    template: def.template,
    data,
    language: row.language,
    ...(def.fonts === undefined ? {} : { fonts: def.fonts }),
  });
  if (bytes.byteLength > MAX_FILE_BYTES) throw new Stop('DOCUMENT_FILE_TOO_LARGE');
  const path = `documents/${row.id}.pdf`;
  // The path is kept before the file is written, so that the prune finds the file of a job that died.
  await runInUnitOfWork(db, async (em) => {
    await em.nativeUpdate(Render, { id: row.id }, { filePath: path });
  });
  const storage = storageOf(context.services.storage, row.tenant);
  await storage.put(path, bytes, { visibility: 'private', maxBytes: MAX_FILE_BYTES });
  // The state and the audit entry are written together, or neither.
  const kept = await runInTransaction(db, async (em) => {
    const current = await em.findOne(Render, { id: row.id });
    if (current === null) return false;
    em.assign(current, { state: 'done', finishedAt: new Date() });
    // Who printed what, never a value of the record.
    recordAudit(em, {
      action: 'documents.render',
      entity: def.entity,
      recordId: row.recordId,
      data: { document: def.name, render: row.id, language: row.language },
    });
    return true;
  });
  // The person cancelled the render while the file was made.
  if (!kept) await storage.delete(path);
}

async function run(options: EngineOptions, id: string, job: JobContext): Promise<void> {
  const row = await runInUnitOfWork(options.db, (em) => em.findOne(Render, { id }));
  // Delivered again after it ended, or cancelled while it waited (Q-01).
  if (row === null || row.state !== 'rendering') return;
  await asAsker(row, async (requestId) => {
    try {
      await produce(options, row, { ...job, requestId });
    } catch (error) {
      const ended = endOf(error);
      const code = ended ?? (job.attempt >= ATTEMPTS ? 'DOCUMENT_RENDER_FAILED' : undefined);
      if (code === undefined) throw error;
      // The detail goes to the log, and what the caller reads is the code.
      if (!(error instanceof Stop)) {
        job.log.error('A document could not be rendered.', {
          document: row.document,
          code,
          reason: error instanceof Error ? error.message : String(error),
        });
      }
      await end(options.db, row.id, code);
      // A failure that kept its turns and used them up is the job's failure too.
      if (ended === undefined) throw error;
    }
  });
}

export function renderJob(options: EngineOptions): JobDef<{ id: string }> {
  return defineJob<{ id: string }>({
    name: RENDER_JOB,
    // Long jobs have a queue of their own, so that they block no urgent one (Q-03).
    queue: 'reports',
    input: z.object({ id: z.string() }),
    attempts: ATTEMPTS,
    timeoutMs: 5 * 60_000,
    handler: (input, context) => run(options, input.id, context),
  });
}

export interface PruneInput {
  readonly db: Database;
  readonly storage: Storage;
  readonly now?: Date;
}

/** Removes a render with its file. The file first: a record with no file is removed again, a file with no record stays. */
export async function removeRender(
  input: { readonly db: Database; readonly storage: Storage },
  row: Pick<RenderRow, 'id' | 'tenant' | 'filePath'>,
): Promise<void> {
  const { filePath } = row;
  if (filePath != null) {
    await inTenant(row.tenant, async () => {
      const storage = storageOf(input.storage, row.tenant);
      if (await storage.exists(filePath)) await storage.delete(filePath);
    });
  }
  await runInTransaction(input.db, async (em) => {
    await em.nativeDelete(Render, { id: row.id });
  });
}

/** Removes the files and the records of the renders whose time has passed, and gives how many (DOC-07). */
export async function pruneRenders(input: PruneInput): Promise<number> {
  const now = input.now ?? new Date();
  let removed = 0;
  for (;;) {
    const old = await runInUnitOfWork(input.db, (em) =>
      em.find(Render, { expiresAt: { $lt: now } }, { limit: PAGE, orderBy: { id: 'asc' } }),
    );
    for (const row of old) {
      await removeRender(input, row);
      removed += 1;
    }
    if (old.length < PAGE) return removed;
  }
}

export function pruneJob(options: Pick<EngineOptions, 'db' | 'services'>): JobDef<Record<string, never>> {
  return defineJob<Record<string, never>>({
    name: PRUNE_JOB,
    queue: 'default',
    input: z.object({}),
    handler: async () => {
      await pruneRenders({ db: options.db, storage: options.services().storage });
    },
  });
}

export { DEFAULT_RETENTION_HOURS };
