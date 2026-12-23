/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/lib/inbox.test.ts
 * @description Tests of what the notification screens decide and call: a notification, a safe link, the preferences, the people of a message (UI-30, NTF-01 to NTF-06).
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

import { createAdminClient } from '@bieberkit/admin-core';
import { describe, expect, it } from 'vitest';
import {
  categoriesOf,
  countText,
  inboxApi,
  isOn,
  readNote,
  safeLink,
  toneOf,
  notUserIds,
  toSend,
  mailAllowed,
  UNREAD_EVERY_MS,
  unreadPoll,
  changesUnread,
} from './inbox.ts';

const json = (body: unknown, status = 200): Response =>
  new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

interface Call {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}

function api(answer: (path: string) => Response = () => json({})) {
  const calls: Call[] = [];
  const fetcher: typeof fetch = async (input, init) => {
    const path = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    calls.push({
      method: init?.method ?? 'GET',
      path,
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    });
    return answer(path);
  };
  return { inbox: inboxApi(createAdminClient({ fetch: fetcher })), calls };
}

describe('UI-30 the bell and the levels', () => {
  it('UI-30 reads the last notifications for the bell, by the route of the inbox', async () => {
    const { inbox, calls } = api(() =>
      json({ data: [{ id: 'n1', title: 'Hi', createdAt: 'x' }], meta: { pageSize: 5, nextCursor: null } }),
    );
    expect((await inbox.latest(5)).map((note) => note.title)).toEqual(['Hi']);
    expect(calls.map((call) => [call.method, call.path])).toEqual([['GET', '/api/v1/notifications/me?pageSize=5']]);
  });

  it('UI-40 gives each level a tone, an error the one of danger, and an unknown one none of alarm', () => {
    expect(['info', 'success', 'warning', 'error', 'other'].map(toneOf)).toEqual([
      'info',
      'success',
      'warning',
      'danger',
      'neutral',
    ]);
  });
});

describe('UI-30 a notification', () => {
  it('NTF-01 reads what the inbox shows, and whether it was read', () => {
    expect(
      readNote({
        id: 'n1',
        title: 'Hi',
        body: null,
        level: 'info',
        category: 'general',
        link: null,
        readAt: null,
        createdAt: 'x',
      }),
    ).toEqual({ id: 'n1', title: 'Hi', body: '', level: 'info', category: 'general', read: false, createdAt: 'x' });
    expect(readNote({ id: 'n1', readAt: '2026-01-01T00:00:00.000Z', link: '/users' })).toMatchObject({
      read: true,
      link: '/users',
    });
    expect(readNote({ title: 'x' })).toBeUndefined();
  });

  it('SEC-01 follows a link of a page or of the web, and no other', () => {
    expect(safeLink('/admin/users')).toBe('/admin/users');
    expect(safeLink('https://example.com/a')).toBe('https://example.com/a');
    expect(safeLink('javascript:alert(1)')).toBeUndefined();
    expect(safeLink('//evil.example')).toBeUndefined();
    expect(safeLink('/\\evil.example')).toBeUndefined();
    expect(safeLink('data:text/html,x')).toBeUndefined();
    expect(safeLink(undefined)).toBeUndefined();
  });

  it('UI-30 writes a count that fits the header', () => {
    expect(countText(3)).toBe('3');
    expect(countText(100)).toBe('99+');
  });
});

describe('UI-30 the preferences', () => {
  it('NTF-04 takes a missing choice as on', () => {
    const choices = [{ category: 'general', channel: 'mail', enabled: false }];
    expect(isOn(choices, 'general', 'mail')).toBe(false);
    expect(isOn(choices, 'general', 'in-app')).toBe(true);
  });

  it('NTF-04 lists the categories that are known: the general one, those chosen and those received', () => {
    expect(categoriesOf([{ category: 'billing', channel: 'mail', enabled: false }], ['security', 'billing'])).toEqual([
      'billing',
      'general',
      'security',
    ]);
  });
});

describe('UI-30 a message to send', () => {
  it('UI-30 refuses a person who is typed and is not the id of a user', () => {
    const id = '0190a5d2-7b1c-7a3e-8f10-2c4d5e6f7a8b';
    expect(notUserIds([id, 'bob', 'Nguyen Van A', ''])).toEqual(['bob', 'Nguyen Van A', '']);
    expect(notUserIds([id])).toEqual([]);
  });

  it('NTF-06 sends only what is filled in', () => {
    expect(
      toSend({ people: ['u1'], title: ' Hello ', body: '', level: 'info', category: '', link: '', mail: false }),
    ).toEqual({
      to: ['u1'],
      title: 'Hello',
      level: 'info',
      channels: ['in-app'],
    });
    expect(
      toSend({ people: ['u1'], title: 'A', body: 'B', level: 'warning', category: 'billing', link: '/x', mail: true }),
    ).toEqual({
      to: ['u1'],
      title: 'A',
      body: 'B',
      level: 'warning',
      category: 'billing',
      link: '/x',
      channels: ['in-app', 'mail'],
    });
  });
});

describe('UI-30 the calls of the notification screens', () => {
  it('NTF-02 NTF-03 counts, marks as read and deletes', async () => {
    const { inbox, calls } = api((path) => (path.endsWith('unread-count') ? json({ count: 4 }) : json(null, 204)));
    expect(await inbox.unread()).toBe(4);
    await inbox.markRead('n1');
    await inbox.markAllRead();
    await inbox.remove('n1');
    expect(calls.map((call) => [call.method, call.path])).toEqual([
      ['GET', '/api/v1/notifications/me/unread-count'],
      ['POST', '/api/v1/notifications/me/n1/read'],
      ['POST', '/api/v1/notifications/me/read-all'],
      ['DELETE', '/api/v1/notifications/me/n1'],
    ]);
  });

  it('NTF-04 reads and writes a choice', async () => {
    const { inbox, calls } = api(() => json({ data: [{ category: 'general', channel: 'mail', enabled: false }] }));
    expect(await inbox.preferences()).toEqual([{ category: 'general', channel: 'mail', enabled: false }]);
    await inbox.choose({ category: 'general', channel: 'mail', enabled: true });
    expect(calls[1]).toMatchObject({
      method: 'PUT',
      path: '/api/v1/notifications/me/preferences',
      body: { data: [{ category: 'general', channel: 'mail', enabled: true }] },
    });
  });

  it('NTF-06 sends and says how many were written, and finds people', async () => {
    const { inbox, calls } = api((path) =>
      path.includes('/users/')
        ? json({ data: [{ id: 'u1', name: 'Ada', email: 'a@x.co' }] })
        : json({ created: 2, queued: false }, 202),
    );
    const message = { to: ['u1'], title: 'A', level: 'info', channels: ['in-app'] };
    expect(await inbox.send(message)).toEqual({ created: 2, queued: false });
    expect(await inbox.findPeople('ad')).toEqual([{ id: 'u1', name: 'Ada', email: 'a@x.co' }]);
    expect(calls[0]).toMatchObject({ method: 'POST', path: '/api/v1/notifications/send', body: message });
    expect(calls[1]?.path).toBe('/api/v1/users/users?q=ad&pageSize=10');
  });
});

const answering = (request: () => Promise<unknown>) => ({ request });

const asked = (data: unknown): Promise<boolean> => mailAllowed(answering(async () => ({ data })));

describe('SET-07 UI-30 whether a notification may go by mail', () => {
  it('SET-07 is off only where an administrator turned it off', async () => {
    expect(await asked({ 'notifications.channels.mail': false })).toBe(false);
    expect(await asked({ 'notifications.channels.mail': true })).toBe(true);
    expect(await asked({})).toBe(true);
  });

  it('SET-07 is on where the project has no settings to ask', async () => {
    const refused = answering(async () => {
      throw new Error('404');
    });
    expect(await mailAllowed(refused)).toBe(true);
  });
});

describe('RT-03 the unread count and the stream', () => {
  it('RT-03 while the stream is up the unread count is not polled, and a notifications signal makes it stale', () => {
    expect(unreadPoll(true)).toBe(false);
    expect(changesUnread({ event: 'notifications.created' })).toBe(true);
    expect(changesUnread({ event: 'crm.deal.won', entity: 'crm.Deal', id: 'd1' })).toBe(false);
  });

  it('RT-02 without a stream the count is read each minute as before', () => {
    expect(UNREAD_EVERY_MS).toBe(60_000);
    expect(unreadPoll(false)).toBe(60_000);
  });
});
