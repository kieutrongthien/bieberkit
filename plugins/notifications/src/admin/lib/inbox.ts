/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/lib/inbox.ts
 * @description The calls and rules of the notification screens: a notification, the links that are followed, the preferences, and a message to send (UI-30, NTF-01 to NTF-06).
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

import { listOf, queryOf } from '@bieberkit/admin-core';
import type { AdminClient } from '@bieberkit/admin-core';

const BASE = '/api/v1/notifications';
export const INBOX: string = `${BASE}/me`;
export const CHANNELS: readonly string[] = ['in-app', 'mail'];
export const LEVELS: readonly string[] = ['info', 'success', 'warning', 'error'];

/**
 * Whether a notification may go by mail, which the public settings say (SET-07). A project without the settings plugin has no
 * such route, and there it may.
 */
export async function mailAllowed(client: Pick<AdminClient, 'request'>): Promise<boolean> {
  try {
    const body: unknown = await client.request('GET', '/api/v1/settings/public');
    const data: unknown = Reflect.get(Object(body), 'data');
    return Reflect.get(Object(data), 'notifications.channels.mail') !== false;
  } catch {
    return true;
  }
}

export interface Note {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly level: string;
  readonly category: string;
  /** Only a link that is safe to follow. */
  readonly link?: string;
  readonly read: boolean;
  readonly createdAt: string;
}

/** Whether a category reaches a channel. A choice that was never made is on (NTF-04). */
export interface Choice {
  readonly category: string;
  readonly channel: string;
  readonly enabled: boolean;
}

export interface Message {
  readonly to: readonly string[];
  readonly title: string;
  readonly body?: string;
  readonly level: string;
  readonly category?: string;
  readonly link?: string;
  readonly channels: readonly string[];
}

export interface MessageForm {
  readonly people: readonly string[];
  readonly title: string;
  readonly body?: string;
  readonly level: string;
  readonly category?: string;
  readonly link?: string;
  readonly mail?: boolean;
}

export interface PersonRef {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/** A path of this site or an address of the web. A link of a notification is written by whoever sends it (SEC-01). */
export function safeLink(link: unknown): string | undefined {
  if (typeof link !== 'string') return undefined;
  return /^(https?:\/\/|\/(?![/\\]))/i.test(link) ? link : undefined;
}

export function readNote(row: Record<string, unknown>): Note | undefined {
  if (typeof row['id'] !== 'string') return undefined;
  const link = safeLink(row['link']);
  return {
    id: row['id'],
    title: text(row['title']),
    body: text(row['body']),
    level: text(row['level']),
    category: text(row['category']),
    ...(link === undefined ? {} : { link }),
    read: typeof row['readAt'] === 'string',
    createdAt: text(row['createdAt']),
  };
}

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const TONES: Readonly<Record<string, Tone>> = { info: 'info', success: 'success', warning: 'warning', error: 'danger' };

/** The tone of the badge of a level. */
export const toneOf = (level: string): Tone => TONES[level] ?? 'neutral';

export const countText = (count: number): string => (count > 99 ? '99+' : String(count));

export const isOn = (choices: readonly Choice[], category: string, channel: string): boolean =>
  choices.find((choice) => choice.category === category && choice.channel === channel)?.enabled ?? true;

export const categoriesOf = (choices: readonly Choice[], received: readonly string[]): readonly string[] =>
  [...new Set(['general', ...choices.map((choice) => choice.category), ...received])].toSorted((a, b) =>
    a.localeCompare(b),
  );

/** What was typed, or nothing for a field that was left empty. */
const filled = (value: string | undefined): string | undefined => {
  const found = value?.trim();
  return found === '' ? undefined : found;
};

const USER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The people that are not the id of a user: what is typed in place of a pick is refused here, before the server is asked. */
export const notUserIds = (people: readonly string[]): string[] => people.filter((person) => !USER_ID.test(person));

export function toSend(form: MessageForm): Message {
  const body = filled(form.body);
  const category = filled(form.category);
  const link = filled(form.link);
  return {
    to: form.people,
    title: form.title.trim(),
    ...(body === undefined ? {} : { body }),
    level: form.level,
    ...(category === undefined ? {} : { category }),
    ...(link === undefined ? {} : { link }),
    channels: form.mail === true ? ['in-app', 'mail'] : ['in-app'],
  };
}

const readChoice = (row: Record<string, unknown>): Choice | undefined =>
  typeof row['category'] === 'string'
    ? { category: row['category'], channel: text(row['channel']), enabled: row['enabled'] === true }
    : undefined;

export const readPerson = (row: Record<string, unknown>): PersonRef | undefined =>
  typeof row['id'] === 'string' ? { id: row['id'], name: text(row['name']), email: text(row['email']) } : undefined;

export interface InboxApi {
  unread(): Promise<number>;
  /** The newest notifications, for the bell. */
  latest(count: number): Promise<readonly Note[]>;
  markRead(id: string): Promise<void>;
  markAllRead(): Promise<void>;
  remove(id: string): Promise<void>;
  preferences(): Promise<readonly Choice[]>;
  choose(choice: Choice): Promise<void>;
  send(message: Message): Promise<{ readonly created: number; readonly queued: boolean }>;
  findPeople(q: string): Promise<readonly PersonRef[]>;
}

const one = (id: string): string => `${INBOX}/${encodeURIComponent(id)}`;

export function inboxApi(client: Pick<AdminClient, 'request'>): InboxApi {
  return {
    async unread() {
      const body = await client.request('GET', `${INBOX}/unread-count`);
      return isRecord(body) && typeof body['count'] === 'number' ? body['count'] : 0;
    },
    async latest(count) {
      return listOf(await client.request('GET', `${INBOX}${queryOf({ pageSize: count })}`), readNote).rows;
    },
    async markRead(id) {
      await client.request('POST', `${one(id)}/read`);
    },
    async markAllRead() {
      await client.request('POST', `${INBOX}/read-all`);
    },
    async remove(id) {
      await client.request('DELETE', one(id));
    },
    async preferences() {
      return listOf(await client.request('GET', `${INBOX}/preferences`), readChoice).rows;
    },
    async choose(choice) {
      await client.request('PUT', `${INBOX}/preferences`, { body: { data: [choice] } });
    },
    async send(message) {
      const body = await client.request('POST', `${BASE}/send`, { body: message });
      const answer = isRecord(body) ? body : {};
      return {
        created: typeof answer['created'] === 'number' ? answer['created'] : 0,
        queued: answer['queued'] === true,
      };
    },
    async findPeople(q) {
      return listOf(await client.request('GET', `/api/v1/users/users${queryOf({ q, pageSize: 10 })}`), readPerson).rows;
    },
  };
}

/** Without a stream of signals, the count is read again each minute (RT-02). */
export const UNREAD_EVERY_MS = 60_000;

/** How often the count is read: never while the stream is up, for the stream says when it changes (RT-03). */
export const unreadPoll = (streamUp: boolean): number | false => (streamUp ? false : UNREAD_EVERY_MS);

/** The event that the notifier emits when a notification is made for a person, and tells the stream of that person (RT-01). */
export const CREATED_EVENT = 'notifications.created';

/** Whether a signal means that the unread count of this person changed. */
export const changesUnread = (signal: { readonly event: string }): boolean => signal.event === CREATED_EVENT;
