/**
 * BieberKit
 *
 * @file        plugins/privacy/src/services/consent.ts
 * @description Reads and stores consent decisions by the digest of a visitor token.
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

import { createHash, randomBytes } from 'node:crypto';
import { runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { Consent } from '../entities/consent.ts';

const COOKIE = '__Host-bk_consent=';
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

export interface Choices {
  readonly analytics: boolean;
  readonly marketing: boolean;
}

export interface ConsentState extends Choices {
  readonly answered: boolean;
}

export interface ConsentChange extends Choices {
  readonly source: 'banner' | 'preferences';
}

const unanswered: ConsentState = { answered: false, analytics: false, marketing: false };

function tokenOf(cookie: string | string[] | undefined): string | undefined {
  if (typeof cookie !== 'string') return undefined;
  const value = cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(COOKIE))
    ?.slice(COOKIE.length);
  return value !== undefined && TOKEN.test(value) ? value : undefined;
}

const visitorOf = (token: string): string => createHash('sha256').update(token).digest('hex');

export async function readConsent(db: Database, cookie: string | string[] | undefined): Promise<ConsentState> {
  const token = tokenOf(cookie);
  if (token === undefined) return unanswered;
  return runInUnitOfWork(db, async (em) => {
    const entity = em.getMetadata().getByClassName(Consent.name).class;
    const row: unknown = await em.findOne(
      entity,
      { visitor: visitorOf(token) },
      {
        orderBy: { createdAt: 'desc', id: 'desc' },
      },
    );
    if (typeof row !== 'object' || row === null) return unanswered;
    return {
      answered: true,
      analytics: Reflect.get(row, 'analytics') === true,
      marketing: Reflect.get(row, 'marketing') === true,
    };
  });
}

export async function storeConsent(
  db: Database,
  cookie: string | string[] | undefined,
  change: ConsentChange,
): Promise<{
  readonly state: ConsentState;
  readonly setCookie: string | undefined;
}> {
  const existing = tokenOf(cookie);
  const token = existing ?? randomBytes(32).toString('base64url');
  await runInTransaction(db, async (em) => {
    const entity = em.getMetadata().getByClassName(Consent.name).class;
    em.create(entity, { visitor: visitorOf(token), ...change });
    await em.flush();
  });
  return {
    state: { answered: true, analytics: change.analytics, marketing: change.marketing },
    setCookie:
      existing === undefined
        ? COOKIE + token + '; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax'
        : undefined,
  };
}
