/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/lib/settings.test.ts
 * @description Tests of what the settings screen decides and calls: a control for each type, drafts, groups, the file of an import (UI-29, SET-01 to SET-07, OPS-03).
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
  controlOf,
  draftOf,
  findSettings,
  groupsOf,
  pendingOf,
  readSetting,
  settingsApi,
  sourceOf,
  textOf,
  toImport,
  valueOf,
} from './settings.ts';
import type { Setting } from './settings.ts';

const setting = (over: Partial<Setting> = {}): Setting => ({
  key: 'a.b',
  type: 'string',
  label: { en: 'A name', vi: 'Một tên' },
  description: {},
  group: 'general',
  scope: 'global',
  secret: false,
  values: [],
  default: '',
  value: '',
  hasValue: false,
  fromServer: false,
  ...over,
});

const json = (body: unknown, status = 200): Response =>
  new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

describe('UI-29 what one save of the whole page sends', () => {
  const name = setting({ key: 'site.name', value: 'Old' });
  const open = setting({ key: 'site.open', type: 'boolean', default: false, value: false });
  const token = setting({ key: 'mail.token', secret: true, value: null, hasValue: true });
  const extra = setting({ key: 'site.extra', type: 'custom', default: {}, value: { a: 1 } });
  const all = [name, open, token, extra];

  it('UI-29 sends each value that differs from the stored one, in the order of the page', () => {
    const drafts = new Map<string, string | boolean>([
      ['site.open', true],
      ['site.name', 'New'],
    ]);
    expect(pendingOf(all, drafts)).toEqual({
      changes: [
        { key: 'site.name', value: 'New' },
        { key: 'site.open', value: true },
      ],
      bad: [],
    });
  });

  it('UI-29 sends nothing for a value that was typed back, and nothing for a secret that was not typed', () => {
    const drafts = new Map([
      ['site.name', 'Old'],
      ['mail.token', ''],
    ]);
    expect(pendingOf(all, drafts)).toEqual({ changes: [], bad: [] });
    expect(pendingOf(all, new Map([['mail.token', 's3cret']])).changes).toEqual([
      { key: 'mail.token', value: 's3cret' },
    ]);
  });

  it('UI-29 names a text that is not JSON, and still sends the others', () => {
    const drafts = new Map([
      ['site.extra', '{ not json'],
      ['site.name', 'New'],
    ]);
    expect(pendingOf(all, drafts)).toEqual({ changes: [{ key: 'site.name', value: 'New' }], bad: ['site.extra'] });
  });

  it('UI-29 sends nothing for a number that was emptied', () => {
    const many = setting({ key: 'site.many', type: 'number', default: 5, value: 5 });
    expect(pendingOf([many], new Map([['site.many', null]]))).toEqual({ changes: [], bad: [] });
  });
});

describe('UI-29 a setting as the screen holds it', () => {
  it('UI-29 reads what the API says, and a group of its own when none is declared', () => {
    expect(readSetting({ key: 'a.b', type: 'boolean', value: true, default: false, hasValue: true })).toMatchObject({
      key: 'a.b',
      group: 'general',
      value: true,
      hasValue: true,
      secret: false,
    });
    expect(readSetting({ type: 'string' })).toBeUndefined();
  });

  it('UI-05 takes the text of the language, else English, else the key', () => {
    expect(textOf({ en: 'A', vi: 'B' }, 'vi', 'k')).toBe('B');
    expect(textOf({ en: 'A' }, 'zh', 'k')).toBe('A');
    expect(textOf({}, 'zh', 'k')).toBe('k');
  });

  it('UI-29 puts the general group first', () => {
    const security = setting({ key: 'a', group: 'security' });
    const general = setting({ key: 'b', group: 'general' });
    expect(groupsOf([security, general]).map(([group]) => group)).toEqual(['general', 'security']);
  });

  it('UI-29 keeps the other groups and their settings in the order of the API', () => {
    const a = setting({ key: 'a', group: 'x' });
    const b = setting({ key: 'b', group: 'y' });
    const c = setting({ key: 'c', group: 'x' });
    expect(groupsOf([a, b, c])).toEqual([
      ['x', [a, c]],
      ['y', [b]],
    ]);
  });
});

describe('UI-29 a control for each type', () => {
  it('SET-02 follows the declared type, and for json what its value is', () => {
    expect(controlOf(setting())).toBe('string');
    expect(controlOf(setting({ type: 'boolean' }))).toBe('boolean');
    expect(controlOf(setting({ type: 'number' }))).toBe('number');
    expect(controlOf(setting({ type: 'enum', values: ['a'] }))).toBe('enum');
    expect(controlOf(setting({ type: 'json', default: 30, value: 30 }))).toBe('number');
    expect(controlOf(setting({ type: 'json', default: [], value: ['10.0.0.0/8'] }))).toBe('lines');
    expect(controlOf(setting({ type: 'json', default: { a: 1 }, value: { a: 1 } }))).toBe('json');
  });

  it('UI-33 the logo, the logo for dark mode and the favicon are pictures, and the tagline is a text by language', () => {
    for (const key of ['settings.site.logo', 'settings.site.logo-dark', 'settings.site.favicon']) {
      const picture = setting({ key, type: 'json', default: '', value: '/logo.svg' });
      expect([key, controlOf(picture)]).toEqual([key, 'picture']);
      expect(draftOf(picture)).toBe('/logo.svg');
      expect(valueOf(picture, 'data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA');
    }
    const tagline = setting({ key: 'settings.site.tagline', type: 'json', default: {}, value: { en: 'Hi' } });
    expect(controlOf(tagline)).toBe('localized');
    expect(JSON.parse(String(draftOf(tagline)))).toEqual({ en: 'Hi' });
    expect(valueOf(tagline, '{"en":"Hi","vi":"Chào"}')).toEqual({ en: 'Hi', vi: 'Chào' });
  });

  it('SET-06 a secret is written and never shown, whatever its type', () => {
    const secret = setting({ secret: true, value: '********', hasValue: true });
    expect(controlOf(secret)).toBe('secret');
    expect(draftOf(secret)).toBe('');
  });

  it('UI-29 turns a value into what the control holds, and back', () => {
    const lines = setting({ type: 'json', default: [], value: ['a', 'b'] });
    expect(draftOf(lines)).toBe('a\nb');
    expect(valueOf(lines, ' a \n\nc ')).toEqual(['a', 'c']);
    const object = setting({ type: 'json', default: {}, value: { a: 1 } });
    expect(valueOf(object, draftOf(object))).toEqual({ a: 1 });
    expect(valueOf(setting({ type: 'number' }), 5)).toBe(5);
    expect(valueOf(setting(), 'x')).toBe('x');
  });

  it('UI-29 says that a text that is not JSON cannot be saved', () => {
    expect(() => valueOf(setting({ type: 'json', default: {}, value: {} }), '{')).toThrow(SyntaxError);
  });
});

describe('UI-29 the file of an import', () => {
  it('OPS-03 takes an export, and a list of entries', () => {
    const entries = [
      { key: 'a.b', value: 1 },
      { key: 'c.d', secret: true },
    ];
    expect(toImport(JSON.stringify({ version: 1, scope: 'global', settings: entries }))).toEqual(entries);
    expect(toImport(JSON.stringify(entries))).toEqual(entries);
  });

  it('OPS-03 refuses anything else', () => {
    expect(toImport('{')).toBeUndefined();
    expect(toImport('{"settings": 1}')).toBeUndefined();
    expect(toImport('[{"value": 1}]')).toBeUndefined();
  });
});

describe('UI-29 the calls of the settings screen', () => {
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
    return { settings: settingsApi(createAdminClient({ fetch: fetcher })), calls };
  }

  it('UI-29 reads every page of the declarations', async () => {
    const { settings, calls } = api((path) =>
      path.includes('cursor=')
        ? json({ data: [{ key: 'b' }], meta: { nextCursor: null } })
        : json({ data: [{ key: 'a' }], meta: { nextCursor: 'n1' } }),
    );
    expect((await settings.list()).map((item) => item.key)).toEqual(['a', 'b']);
    expect(calls.map((call) => call.path)).toEqual([
      '/api/v1/settings/settings?pageSize=100',
      '/api/v1/settings/settings?pageSize=100&cursor=n1',
    ]);
  });

  it('SET-03 OPS-03 saves, resets, exports and imports with a dry run first', async () => {
    const { settings, calls } = api((path) =>
      path.includes('/import')
        ? json({ dryRun: true, results: [{ key: 'a.b', result: 'updated' }] })
        : json({ version: 1, scope: 'global', settings: [] }),
    );
    await settings.save('a.b', 5);
    await settings.reset('a.b');
    expect(await settings.exportStored()).toMatchObject({ version: 1 });
    expect(await settings.importStored([{ key: 'a.b', value: 5 }], true)).toEqual([{ key: 'a.b', result: 'updated' }]);
    await settings.importStored([{ key: 'a.b', value: 5 }], false);
    expect(calls.map((call) => [call.method, call.path, call.body])).toEqual([
      ['PUT', '/api/v1/settings/settings/a.b', { value: 5 }],
      ['DELETE', '/api/v1/settings/settings/a.b', undefined],
      ['GET', '/api/v1/settings/export', undefined],
      ['POST', '/api/v1/settings/import?dryRun=true', { settings: [{ key: 'a.b', value: 5 }] }],
      ['POST', '/api/v1/settings/import', { settings: [{ key: 'a.b', value: 5 }] }],
    ]);
  });
});

describe('UI-29 SET-05 the controls of a setting', () => {
  it('UI-29 offers a choice of what a list may hold, a colour for the main colour, and one line for each number', () => {
    expect(controlOf(setting({ type: 'json', values: ['image/png'], default: [], value: [] }))).toBe('choices');
    expect(controlOf(setting({ key: 'settings.site.color', type: 'json', default: '', value: '' }))).toBe('color');
    const widths = setting({ type: 'json', default: [], value: [320, 640] });
    expect(controlOf(widths)).toBe('lines');
    expect(draftOf(widths)).toBe('320\n640');
    expect(valueOf(widths, '320\n 800 \n')).toEqual([320, 800]);
    // A list of texts stays one of texts, also when each looks like a number.
    expect(valueOf(setting({ type: 'json', default: ['1'], value: [] }), '2')).toEqual(['2']);
  });

  it('UI-29 compares the choices of a list, not the list itself, and sends them as they are', () => {
    const types = setting({ key: 'm.types', type: 'json', values: ['a', 'b'], default: ['a'], value: ['a'] });
    expect(pendingOf([types], new Map([['m.types', draftOf(types)]])).changes).toEqual([]);
    expect(pendingOf([types], new Map([['m.types', ['a', 'b']]])).changes).toEqual([
      { key: 'm.types', value: ['a', 'b'] },
    ]);
  });
});

const inGroup = (group: string) => setting({ key: `${group}.x`, group });
const ofLooks = (key: string) => setting({ key, group: 'appearance' });

describe('UI-29 SET-05 where a value comes from, and finding a setting', () => {
  it('SET-05 reads the variable, whether the server gave it, and the bounds of a number', () => {
    const read = readSetting({ key: 'a.b', type: 'number', env: 'A_B', fromServer: true, min: 1, max: 9 });
    expect(read).toMatchObject({ env: 'A_B', fromServer: true, min: 1, max: 9 });
    expect(readSetting({ key: 'a.b', type: 'number' })).toMatchObject({ fromServer: false });
  });

  it('SET-05 says that a value was stored here, that the server gave it, or that it is the default', () => {
    expect(sourceOf(setting({ hasValue: true, fromServer: true }))).toBe('stored');
    expect(sourceOf(setting({ fromServer: true, env: 'A_B' }))).toBe('server');
    expect(sourceOf(setting({ env: 'A_B' }))).toBe('default');
  });

  it('UI-29 shows the groups in one order, those that it does not know last', () => {
    const groups = ['zeta', 'media', 'security', 'appearance', 'general'].map(inGroup);
    expect(groupsOf(groups).map(([group]) => group)).toEqual(['appearance', 'general', 'security', 'media', 'zeta']);
  });

  it('UI-29 puts first in a group what a person looks for first, and leaves the rest as the API gives them', () => {
    const given = ['settings.site.appearance', 'x.b', 'settings.site.color', 'x.a', 'settings.site.name'].map(ofLooks);
    expect(groupsOf(given)[0]?.[1].map((item) => item.key)).toEqual([
      'settings.site.name',
      'settings.site.color',
      'settings.site.appearance',
      'x.b',
      'x.a',
    ]);
  });

  it('UI-29 finds settings by their name or help in the language of the person, or by their key, in any case', () => {
    const all = [
      setting({ key: 'media.upload.max-size-mb', label: { en: 'Largest file', vi: 'Dung lượng tối đa' } }),
      setting({ key: 'users.invite.ttl-days', label: { en: 'Days of an invitation' }, description: { en: 'Mail' } }),
    ];
    const keys = (search: string, locale = 'en') => findSettings(all, search, locale).map((item) => item.key);
    expect(keys('  LARGEST ')).toEqual(['media.upload.max-size-mb']);
    expect(keys('dung lượng', 'vi')).toEqual(['media.upload.max-size-mb']);
    expect(keys('mail')).toEqual(['users.invite.ttl-days']);
    expect(keys('ttl-days')).toEqual(['users.invite.ttl-days']);
    expect(keys('')).toHaveLength(2);
  });
});
