/**
 * BieberKit
 *
 * @file        packages/auth/src/link-audit.dialects.test.ts
 * @description Tests of whom the audit names when a link is used: the account of the link and never the cookie of the browser, and nothing for a link that did nothing (AUTHZ-05, AUTH-09).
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

import { expect, it } from 'vitest';
import { AuditLog, runInUnitOfWork } from '@bieberkit/data/orm';
import { authServer, BASE_URL, cookieNamed, cookieOf, PASSWORD } from './testing/auth-server.ts';
import type { AuthServer, ServerReply } from './testing/auth-server.ts';
import { describeDialects } from './testing/dialects.ts';

interface Trail {
  /** The actor and the record of each audit entry of the action. */
  readonly entries: readonly { readonly actorId: string | null; readonly recordId: string | null }[];
  /** The payload of each outbox event of the same name. */
  readonly events: readonly unknown[];
}

const NOTHING: Trail = { entries: [], events: [] };

const named = (id: string): Trail => ({ entries: [{ actorId: id, recordId: id }], events: [{ userId: id }] });

async function trailOf(app: AuthServer, action: string): Promise<Trail> {
  const entries = await runInUnitOfWork(app.db, async (em) => {
    const found = await em.find(AuditLog, { action }, { orderBy: { at: 'asc' } });
    return found.map((row) => ({ actorId: row.actorId ?? null, recordId: row.recordId ?? null }));
  });
  const rows = await app.rows(`select payload from bk_outbox where event = '${action}' order by created_at`);
  const events = rows.map((row): unknown => {
    const payload = row['payload'];
    return typeof payload === 'string' ? JSON.parse(payload) : payload;
  });
  return { entries, events };
}

/** Somebody signed in at the browser, and the account that the link is of. */
async function twoPeople(app: AuthServer): Promise<{ other: { id: string; cookie: string }; owner: string }> {
  const other = await app.login('other@example.vn');
  const up = await app.signUp('an@example.vn', { ip: '203.0.113.50' });
  const user = up.body['user'];
  const owner = typeof user === 'object' && user !== null && 'id' in user ? String(user.id) : '';
  return { other, owner };
}

const follow = (app: AuthServer, link: string, cookie: string | undefined, ip: string): Promise<ServerReply> => {
  const target = new URL(link, BASE_URL);
  return app.send('GET', target.pathname + target.search, { ip, ...(cookie === undefined ? {} : { cookie }) });
};

const BROWSERS = ['signed in as another person', 'not signed in'] as const;
const cookieFor = (browser: (typeof BROWSERS)[number], other: string): string | undefined =>
  browser === 'not signed in' ? undefined : other;

async function resetToken(app: AuthServer): Promise<string> {
  await app.api('POST', '/request-password-reset', {
    ip: '203.0.113.60',
    payload: { email: 'an@example.vn', redirectTo: `${BASE_URL}/reset` },
  });
  return app.mails.find((mail) => mail.kind === 'reset')?.token ?? '';
}

async function verificationToken(app: AuthServer): Promise<string> {
  const signedIn = await app.signIn('an@example.vn', { ip: '203.0.113.61' });
  await app.api('POST', '/send-verification-email', {
    ip: '203.0.113.61',
    cookie: cookieOf(signedIn) ?? '',
    payload: { email: 'an@example.vn' },
  });
  return app.mails.find((mail) => mail.kind === 'verify')?.token ?? '';
}

async function magicLink(app: AuthServer): Promise<string> {
  await app.api('POST', '/sign-in/magic-link', {
    ip: '203.0.113.62',
    payload: { email: 'an@example.vn', callbackURL: '/' },
  });
  return app.mails.find((mail) => mail.kind === 'magic')?.url ?? '';
}

describeDialects('AUTHZ-05 the audit of a link', ({ open }) => {
  for (const browser of BROWSERS) {
    it(`AUTHZ-05 a password reset names the account of the link, in a browser ${browser}`, async () => {
      const app = await authServer(open);
      const { other, owner } = await twoPeople(app);
      const token = await resetToken(app);
      const cookie = cookieFor(browser, other.cookie);
      const reply = await app.api('POST', '/reset-password', {
        ip: '203.0.113.63',
        ...(cookie === undefined ? {} : { cookie }),
        payload: { token, newPassword: `${PASSWORD} again` },
      });
      expect(reply.status).toBe(200);
      expect(await trailOf(app, 'auth.password.reset')).toEqual(named(owner));
    });

    it(`AUTHZ-05 an email verification names the account of the link, in a browser ${browser}`, async () => {
      const app = await authServer(open);
      const { other, owner } = await twoPeople(app);
      const token = await verificationToken(app);
      const link = `/api/auth/verify-email?token=${encodeURIComponent(token)}&callbackURL=%2F`;
      const reply = await follow(app, link, cookieFor(browser, other.cookie), '203.0.113.64');
      expect(reply.status).toBe(302);
      expect(await trailOf(app, 'auth.email.verified')).toEqual(named(owner));
    });

    it(`AUTHZ-05 a magic link that goes on to a page names the account of the link, in a browser ${browser}`, async () => {
      const app = await authServer(open, { magicLink: true });
      const { other, owner } = await twoPeople(app);
      const link = await magicLink(app);
      const before = await trailOf(app, 'auth.session.created');
      const reply = await follow(app, link, cookieFor(browser, other.cookie), '203.0.113.65');
      expect(reply.status).toBe(302);
      const after = await trailOf(app, 'auth.session.created');
      expect({
        entries: after.entries.slice(before.entries.length),
        events: after.events.slice(before.events.length),
      }).toEqual(named(owner));
    });
  }

  it('AUTHZ-05 a reset with a token that was never made writes nothing', async () => {
    const app = await authServer(open);
    const { other } = await twoPeople(app);
    const reply = await app.api('POST', '/reset-password', {
      cookie: other.cookie,
      payload: { token: 'forged', newPassword: `${PASSWORD} again` },
    });
    expect(reply.status).toBeGreaterThanOrEqual(400);
    expect(await trailOf(app, 'auth.password.reset')).toEqual(NOTHING);
  });

  it('AUTHZ-05 a verification link with a forged token, which goes on to a page with the error, writes nothing', async () => {
    const app = await authServer(open);
    const { other } = await twoPeople(app);
    const reply = await follow(
      app,
      '/api/auth/verify-email?token=forged&callbackURL=%2F',
      other.cookie,
      '203.0.113.66',
    );
    expect(reply.status).toBe(302);
    expect(String(reply.headers['location'])).toContain('error=');
    expect(await trailOf(app, 'auth.email.verified')).toEqual(NOTHING);
  });

  it('AUTHZ-05 a verification link that is opened again verifies nothing, and writes nothing more', async () => {
    const app = await authServer(open);
    const { owner } = await twoPeople(app);
    const token = await verificationToken(app);
    const link = `/api/auth/verify-email?token=${encodeURIComponent(token)}&callbackURL=%2F`;
    await follow(app, link, undefined, '203.0.113.67');
    await follow(app, link, undefined, '203.0.113.68');
    expect(await trailOf(app, 'auth.email.verified')).toEqual(named(owner));
  });

  it('AUTHZ-05 a magic link with a forged token, which goes on to a page with the error, writes no session', async () => {
    const app = await authServer(open, { magicLink: true });
    const { other } = await twoPeople(app);
    const before = await trailOf(app, 'auth.session.created');
    const link = '/api/auth/magic-link/verify?token=forged&callbackURL=%2F';
    const reply = await follow(app, link, other.cookie, '203.0.113.69');
    expect(reply.status).toBe(302);
    expect(cookieNamed(reply, '__Host-bk_session')).toBeUndefined();
    expect(await trailOf(app, 'auth.session.created')).toEqual(before);
  });
});
