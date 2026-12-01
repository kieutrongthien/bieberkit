/**
 * BieberKit
 *
 * @file        plugins/redirects/src/services/redirects.ts
 * @description Validates, stores and resolves public site redirect rules.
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

import { createHash } from 'node:crypto';
import { BkError } from '@bieberkit/core';
import { currentEntityManager, runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { HttpError, purgeSite } from '@bieberkit/http';
import { Redirect } from '../entities/redirect.ts';

export const REDIRECT_STATUSES: readonly number[] = [301, 302, 307, 308, 410];
const SITE_ORIGIN = 'https://redirects.invalid';
const PAGE_SIZE = 50;
const POLICY_TAG = ['site:policy'] as const;

interface RedirectAction {
  readonly target?: string;
  readonly status: number;
}

interface RedirectRule extends RedirectAction {
  readonly source: string;
}

export interface PublicationRedirects {
  isReserved(path: string): Promise<boolean>;
  recordMove(previous: string, current: string): Promise<void>;
}

type EntityManager = Parameters<Parameters<typeof runInUnitOfWork>[1]>[0];
const tableOf = (em: EntityManager) => em.getMetadata().getByClassName(Redirect.name).class;
const keyOf = (source: string): string => createHash('sha256').update(source).digest('hex');
const withinLimit = (value: string): boolean => value.length > 0 && value.length <= 2048;
const unsafe = /[\p{Cc}\\\s]/u;

function normalizedPath(value: string): string | undefined {
  if (!withinLimit(value) || !value.startsWith('/') || value.startsWith('//') || unsafe.test(value)) return undefined;
  try {
    const segments = value.split('/').map((segment) => decodeURIComponent(segment).normalize('NFC'));
    if (segments.some((segment) => segment === '.' || segment === '..' || /[\p{Cc}/\\]/u.test(segment)))
      return undefined;
    const path = segments.map((segment) => encodeURIComponent(segment)).join('/');
    return withinLimit(path) ? path : undefined;
  } catch {
    return undefined;
  }
}

function sourceOf(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.includes('?') || value.includes('#')) return undefined;
  const path = normalizedPath(value);
  if (
    path === undefined ||
    /^\/(?:api|health|assets|sitemap|admin)(?:\/|$)/.test(path) ||
    path === '/robots.txt' ||
    path === '/sitemap.xml'
  )
    return undefined;
  return path;
}

function targetOf(value: unknown): string | undefined {
  if (typeof value !== 'string' || !withinLimit(value) || unsafe.test(value) || value.startsWith('//'))
    return undefined;
  const relative = value.startsWith('/');
  const url = relative ? URL.parse(value, SITE_ORIGIN) : URL.parse(value);
  if (
    url === null ||
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.username !== '' ||
    url.password !== ''
  )
    return undefined;
  if (!relative) return withinLimit(url.href) ? url.href : undefined;
  const path = normalizedPath(url.pathname);
  const target = path === undefined || url.origin !== SITE_ORIGIN ? undefined : path + url.search + url.hash;
  return target !== undefined && withinLimit(target) ? target : undefined;
}

function invalid(message: string): never {
  throw new HttpError('REDIRECT_INVALID', 400, message, 'Check the source, destination and HTTP status.');
}

function readRule(row: unknown): RedirectRule | undefined {
  if (typeof row !== 'object' || row === null) return undefined;
  const source: unknown = Reflect.get(row, 'source');
  const status: unknown = Reflect.get(row, 'status');
  if (typeof source !== 'string' || typeof status !== 'number' || !REDIRECT_STATUSES.includes(status)) return undefined;
  if (status === 410) return { source, status };
  const target = targetOf(Reflect.get(row, 'target'));
  return target === undefined ? undefined : { source, status, target };
}

const pathOfTarget = (target: string | undefined): string | undefined =>
  target?.startsWith('/') === true ? URL.parse(target, SITE_ORIGIN)?.pathname : undefined;

async function bySource(em: EntityManager, source: string): Promise<RedirectRule | undefined> {
  return readRule(await em.findOne(tableOf(em), { sourceKey: keyOf(source) }));
}

async function nextEditCreatesLoop(em: EntityManager, source: string, target: string | undefined): Promise<boolean> {
  const visited = new Set([source]);
  let next = pathOfTarget(target);
  while (next !== undefined) {
    if (visited.has(next) || visited.size === 32) return true;
    visited.add(next);
    next = pathOfTarget((await bySource(em, next))?.target);
  }
  return false;
}

export async function lookupRedirect(db: Database, path: unknown): Promise<RedirectAction | null> {
  const source = sourceOf(path);
  if (source === undefined) return null;
  return runInUnitOfWork(db, async (em) => {
    const rule = await bySource(em, source);
    if (rule === undefined || (await nextEditCreatesLoop(em, source, rule.target))) return null;
    return rule.target === undefined ? { status: rule.status } : { status: rule.status, target: rule.target };
  });
}

export async function listRedirects(
  db: Database,
  page: number,
): Promise<{ readonly data: readonly RedirectRule[]; readonly total: number }> {
  return runInUnitOfWork(db, async (em) => {
    const [rows, total] = await em.findAndCount(
      tableOf(em),
      {},
      {
        orderBy: { source: 'asc', id: 'asc' },
        offset: (page - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
      },
    );
    const data = rows.flatMap((row) => {
      const rule = readRule(row);
      return rule === undefined ? [] : [rule];
    });
    return { data, total };
  });
}

function normalizedRule(input: unknown): RedirectRule {
  if (typeof input !== 'object' || input === null) return invalid('Send a redirect rule.');
  const source = sourceOf(Reflect.get(input, 'source'));
  const status: unknown = Reflect.get(input, 'status');
  const destination: unknown = Reflect.get(input, 'target');
  const target = targetOf(destination);
  if (source === undefined) return invalid('The source must be a public site path.');
  if (typeof status !== 'number' || !REDIRECT_STATUSES.includes(status))
    return invalid('Choose a supported HTTP status.');
  if (status === 410 ? destination !== undefined : target === undefined)
    return invalid('Check the destination for this status.');
  return target === undefined ? { source, status } : { source, status, target };
}

async function storeRedirect(em: EntityManager, rule: RedirectRule): Promise<RedirectRule> {
  const { source, status, target } = rule;
  if (await nextEditCreatesLoop(em, source, target)) return invalid('This rule would create a redirect loop.');
  const entity = tableOf(em);
  const sourceKey = keyOf(source);
  const existing: unknown = await em.findOne(entity, { sourceKey });
  if (typeof existing === 'object' && existing !== null) {
    const previous = readRule(existing);
    if (previous?.status === status && previous.target === target) return rule;
    Reflect.set(existing, 'status', status);
    Reflect.set(existing, 'target', target ?? null);
  } else {
    em.create(entity, { ...rule, sourceKey });
  }
  purgeSite(em, POLICY_TAG);
  await em.flush();
  return rule;
}

export async function saveRedirect(db: Database, input: unknown): Promise<RedirectRule> {
  const rule = normalizedRule(input);
  return runInTransaction(db, (em) => storeRedirect(em, rule));
}

function publicationTransaction(): EntityManager {
  const em = currentEntityManager();
  if (em?.isInTransaction() !== true) {
    throw new BkError('Update publication paths inside the publishing transaction.', { code: 'REDIRECT_TRANSACTION' });
  }
  return em;
}

export const publicationRedirects: PublicationRedirects = {
  async isReserved(path) {
    const source = sourceOf(path);
    if (source === undefined) return invalid('The path must be a public site path.');
    const em = publicationTransaction();
    return (await em.count(tableOf(em), { sourceKey: keyOf(source) })) > 0;
  },
  async recordMove(previous, current) {
    const em = publicationTransaction();
    await storeRedirect(em, normalizedRule({ source: previous, status: 301, target: current }));
  },
};

export async function deleteRedirect(db: Database, input: unknown): Promise<void> {
  const source = sourceOf(input);
  if (source === undefined) return invalid('The source must be a public site path.');
  await runInTransaction(db, async (em) => {
    const removed = await em.nativeDelete(tableOf(em), { sourceKey: keyOf(source) });
    if (removed > 0) {
      purgeSite(em, POLICY_TAG);
      await em.flush();
    }
  });
}
