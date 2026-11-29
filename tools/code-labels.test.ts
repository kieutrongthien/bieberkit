/**
 * BieberKit
 *
 * @file        tools/code-labels.test.ts
 * @description Every permission of the base plugins, and every group of them, has a name that a person reads, in each language of the admin (UI-39).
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

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { securitySettings } from '../packages/auth/src/index.ts';
import type { ModuleDef } from '../packages/core/src/index.ts';
import type { EntityDef } from '../packages/data/src/index.ts';
import { createTestApp } from '../packages/testing/src/index.ts';
import type { TestApp } from '../packages/testing/src/index.ts';
import audit from '../plugins/audit-log/src/index.ts';
import media from '../plugins/media/src/index.ts';
import notifications from '../plugins/notifications/src/index.ts';
import roles from '../plugins/roles/src/index.ts';
import settings from '../plugins/settings/src/index.ts';
import { declarations } from '../plugins/settings/src/settings/site.ts';
import users from '../plugins/users/src/index.ts';

const PLUGINS = ['users', 'roles', 'settings', 'media', 'notifications', 'audit-log'];
const LANGUAGES = ['en', 'vi', 'zh'];

interface Permission {
  readonly name: string;
  readonly module: string;
}

let app: TestApp;
let catalog: readonly Permission[] = [];

beforeAll(async () => {
  app = await createTestApp({ modules: BASE.map((plugin) => plugin.module) });
  const admin = await app.actingAs(app.newUser(), ['admin']);
  const reply = await admin.get('/api/v1/roles/permissions');
  const found: unknown = reply.body['data'];
  catalog = (Array.isArray(found) ? found : []).map((row: unknown) => ({
    name: String(Reflect.get(Object(row), 'name')),
    module: String(Reflect.get(Object(row), 'module')),
  }));
});

afterAll(async () => {
  await app.close();
});

async function textsOf(language: string): Promise<Record<string, string>> {
  let texts: Record<string, string> = {};
  for (const plugin of PLUGINS) {
    const found: unknown = await import(`../plugins/${plugin}/src/admin/messages/${language}.ts`);
    texts = { ...texts, ...Object(Reflect.get(Object(found), language)) };
  }
  return texts;
}

describe('UI-39 the names of the codes of the base plugins', () => {
  it.each(LANGUAGES)('UI-39 every permission and every group has a name in %s', async (language) => {
    const texts = await textsOf(language);
    const written = new Set(
      Object.entries(texts)
        .filter(([, text]) => text !== '')
        .map(([key]) => key.replace(/^[^.]+\.codes\./, '')),
    );
    const wanted = [
      ...catalog.map((entry) => `permission.${entry.name}`),
      ...new Set(catalog.map((entry) => `module.${entry.module}`)),
    ];
    expect(catalog.length).toBeGreaterThan(15);
    expect(wanted.filter((key) => !written.has(key))).toEqual([]);
  });
});

describe('UI-05 the settings that the framework and the base plugins declare', () => {
  const all = [...declarations, ...securitySettings];

  it('UI-05 say their name, and their help when they have one, in each language', () => {
    const missing = all.flatMap((setting) =>
      [
        { name: 'label', texts: setting.label },
        { name: 'description', texts: setting.description },
      ].flatMap((part) =>
        part.texts === undefined
          ? []
          : LANGUAGES.filter((language) => String(Reflect.get(Object(part.texts), language) ?? '').trim() === '').map(
              (language) => `${setting.key} ${part.name} ${language}`,
            ),
      ),
    );
    expect(missing).toEqual([]);
  });

  it('UI-39 name nothing by a word of the code', () => {
    const words = all.flatMap((setting) =>
      Object.values({ ...setting.description })
        .flatMap((text) => text.match(/\b[a-z]+[A-Z][A-Za-z]*\b/g) ?? [])
        .map((word) => `${setting.key}: ${word}`),
    );
    expect(words).toEqual([]);
  });
});

interface ShownField {
  readonly key: string;
  readonly values: readonly string[];
}

const BASE = [users, roles, settings, notifications, media, audit];

const isEntity = (value: unknown): value is EntityDef<string> =>
  typeof value === 'object' && value !== null && 'fields' in value && 'api' in value;

function declaredBy(module: ModuleDef): readonly EntityDef<string>[] {
  const found: unknown = Reflect.get(Object(module.contributions), 'entities');
  return Array.isArray(found) ? found.filter(isEntity) : [];
}

/** The entities of the base plugins that have an API, so the generic screens show them: their fields under the keys of the API. */
function shownEntities(): readonly { readonly name: string; readonly fields: readonly ShownField[] }[] {
  return BASE.flatMap((plugin) => declaredBy(plugin.module))
    .filter((entity) => Object.values(entity.api).includes(true))
    .map((entity) => ({
      name: entity.name,
      fields: Object.entries(entity.fields).map(([name, field]) => ({
        key: field.kind === 'belongsTo' ? `${name}Id` : name,
        values: field.values ?? [],
      })),
    }));
}

describe('UI-39 the names of what the generic screens show of the base plugins', () => {
  it.each(LANGUAGES)('UI-39 every field and every choice of their entities has a name in %s', async (language) => {
    const texts = await textsOf(language);
    const written = new Set(
      Object.entries(texts)
        .filter(([, text]) => text !== '')
        .map(([key]) => key.replace(/^[^.]+\.codes\./, '')),
    );
    const entities = shownEntities();
    expect(entities.map((entity) => entity.name)).toContain('notifications.Notification');
    const wanted = entities.flatMap((entity) =>
      entity.fields
        .filter((field) => field.key !== 'id')
        .flatMap((field) => [`field.${entity.name}.${field.key}`, ...field.values.map((value) => `value.${value}`)]),
    );
    expect(wanted.filter((key) => !written.has(key))).toEqual([]);
  });
});

const ROOT = join(import.meta.dirname, '..');

/** The sources that write to the audit log: the framework and the base plugins, without their tests and their screens. */
function sources(): string[] {
  const folders = [
    ...['auth', 'data', 'http', 'transfer'].map((name) => `packages/${name}/src`),
    ...PLUGINS.map((name) => `plugins/${name}/src`),
  ];
  return folders.flatMap((folder) =>
    readdirSync(join(ROOT, folder), { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
      .filter((file) => !file.startsWith('admin/') && !file.startsWith('testing/'))
      .map((file) => readFileSync(join(ROOT, folder, file), 'utf8')),
  );
}

/** How the code names an action that it records. A new way of writing one is added here, with its action in `KNOWN`. */
const WAYS: readonly RegExp[] = [
  /\baction: '([a-z-]+(?:\.[a-z-]+)+)'/g,
  /\baudit\(em, (?:[\w.]+, )?'([a-z-]+(?:\.[a-z-]+)+)'/g,
  /\bchanged\(em, '([a-z-]+(?:\.[a-z-]+)+)'/g,
  /\bremoveWithObject\([^;]*?'([a-z-]+(?:\.[a-z-]+)+)'\)/g,
  // The tables of the sign in routes: the path of a call and the action that it leaves.
  /'\/[a-z0-9/-]+': '(auth\.[a-z-]+\.[a-z-]+)'/g,
  /\baction: '(transfer\.[a-z]+)'/g,
];

/** The actions that are not written as one text: both ends of an impersonation. */
const BUILT = ['auth.impersonation.start', 'auth.impersonation.end'];

/** A sample of each way, so that this test notices when it stops seeing one. */
const KNOWN = [
  'users.user.created',
  'auth.role.assigned',
  'auth.session.created',
  'auth.signin.failed',
  'media.file.expired',
  'media.folder.renamed',
  'media.folder.moved',
  'notifications.notification.sent',
  'settings.setting.updated',
  'audit-log.hold.placed',
  'audit.pruned',
  'transfer.import',
  'authz.denied',
];

/** The kinds of record that these actions are about. */
const RECORDS = [
  'authUser',
  'auth.User',
  'authRole',
  'authApiKey',
  'settings.Setting',
  'media.Media',
  'media.Folder',
  'notifications.Notification',
  'bieberkit.AuditHold',
];

function recorded(): string[] {
  const found = new Set(BUILT);
  for (const text of sources())
    for (const way of WAYS) for (const match of text.matchAll(way)) found.add(match[1] ?? '');
  return [...found].toSorted((a, b) => a.localeCompare(b));
}

describe('UI-39 the names of what the audit log holds', () => {
  const actions = recorded();

  it('UI-39 finds the actions that it guards', () => {
    expect(actions).toEqual(expect.arrayContaining(KNOWN));
  });

  it.each(LANGUAGES)('UI-39 every recorded action and kind of record has a name in %s', async (language) => {
    const texts = await textsOf(language);
    const written = new Set(
      Object.entries(texts)
        .filter(([, text]) => text !== '')
        .map(([key]) => key.replace(/^[^.]+\.codes\./, '')),
    );
    const wanted = [...actions.map((action) => `audit.${action}`), ...RECORDS.map((entity) => `entity.${entity}`)];
    expect(wanted.filter((key) => !written.has(key))).toEqual([]);
  });
});
