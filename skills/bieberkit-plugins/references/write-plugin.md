<!--
  BieberKit

  @file        skills/bieberkit-plugins/references/write-plugin.md
  @description Reference for writing the backend of a plugin: the definition, its folders, a compiled example and how plugins use each other.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# Write the backend of a plugin

`bieberkit make:plugin bieberkit-plugin-notes` writes the skeleton. `src/index.ts` declares, and holds no logic. The folders are those of a module (`bieberkit-add-module`): `entities/`, `services/`, `routes/`, `actions/`, `jobs/`, `events/`, `workflows/`, `settings/`.

## `definePlugin`

| Field                                                                                                                             | Meaning                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `name`, `version`                                                                                                                 | The npm name and the version of the package (`pkg.version`). The module name is the short name (`@bieberkit/plugin-seo` gives `seo`) |
| `core`                                                                                                                            | The range of `@bieberkit/core` it supports (`'*'` while you develop)                                                                 |
| `dialects`                                                                                                                        | `['postgres', 'mysql', 'sqlite']`: the ones it works on. The CLI refuses to install it on another                                    |
| `requires`, `conflicts`                                                                                                           | `{ users: '^1' }` and a list of plugin names. Exact, `^`, `~`, `>=` and `*` ranges                                                   |
| `env`                                                                                                                             | Its environment keys, each prefixed with the short name in upper case                                                                |
| `permissions`                                                                                                                     | The permission strings of its routes that no entity declares, each starting with `<short>.`                                          |
| `options`                                                                                                                         | A parser for the options given in `bieberkit.config.ts`: `['name', { ... }]`                                                         |
| `entities`, `routes`, `jobs`, `subscriptions`, `schedules`, `settings`, `workflows`, `scopedPermissions`, `migrations`, `extends` | The contributions of a module                                                                                                        |
| `services`                                                                                                                        | `{ name: { scope: 'singleton', deps: [...], create(services) } }`, typed through `ServiceRegistry`                                   |
| `seed`                                                                                                                            | `async (services) => void`: starter data, idempotent. Run by `bieberkit db:seed`                                                     |

The static `bieberkit` field of `package.json` (tables, routes, permissions, env, requires) is derived from this definition by `pnpm build` (`bieberkit build`) and checked by `bieberkit build --check`.

## A plugin that compiles

```ts title="plugins/notes/src/entities/note.ts"
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';

export const Note: EntityDef<'notes.Note'> = defineEntity({
  name: 'notes.Note',
  table: 'notes_notes',
  fields: {
    id: f.id(),
    title: f.string({ min: 1, max: 200 }).index(),
    body: f.text({ max: 5000 }).optional(),
    pinned: f.boolean().default(false),
  },
  permissions: { read: 'notes.read', create: 'notes.manage', update: 'notes.manage', delete: 'notes.manage' },
  label: { en: 'Note' },
  api: { list: true, get: true, create: true, update: true, delete: true },
});
```

```ts title="plugins/notes/src/services/pins.ts"
import { runInTransaction } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';

export interface PinService {
  /** How many notes are pinned. */
  count(): Promise<number>;
}

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    pins: PinService;
  }
}

type EntityManager = Parameters<Parameters<typeof runInTransaction>[1]>[0];

const classOf = (em: EntityManager, name: string): abstract new (...args: never[]) => object =>
  em.getMetadata().getByClassName(name).class;

export function createPinService(db: Database): PinService {
  return {
    count: () => runInTransaction(db, (em) => em.count(classOf(em, 'notes.Note'), { pinned: true })),
  };
}
```

```ts title="plugins/notes/src/index.ts"
import { definePlugin, env } from '@bieberkit/core';
import type { PluginDef } from '@bieberkit/core';
import { Note } from './entities/note.ts';
import { createPinService } from './services/pins.ts';

export { Note } from './entities/note.ts';
export type { PinService } from './services/pins.ts';

const plugin: PluginDef = definePlugin({
  name: 'bieberkit-plugin-notes',
  version: '0.1.0',
  core: '*',
  dialects: ['postgres', 'mysql', 'sqlite'],
  env: {
    NOTES_MAX_PINNED: env.int({ min: 1, max: 100 }).default(10).describe('The most notes that may be pinned at once'),
  },
  permissions: ['notes.read', 'notes.manage'],
  entities: [Note],
  services: {
    pins: { scope: 'singleton', deps: ['database'], create: (services) => createPinService(services.database) },
  },
});

export default plugin;
```

```ts title="plugins/notes/src/index.test.ts"
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from '@bieberkit/testing';
import type { TestApp } from '@bieberkit/testing';
import plugin, { Note } from './index.ts';

describe('bieberkit-plugin-notes', () => {
  let app: TestApp;
  beforeAll(async () => {
    app = await createTestApp({ modules: [plugin.module] });
  });
  afterAll(async () => {
    await app.close();
  });

  it('declares its permissions and the table of its entity', () => {
    expect(plugin.permissions).toEqual(['notes.read', 'notes.manage']);
    expect(Note.table).toBe('notes_notes');
  });

  it('counts the pinned notes through its service', async () => {
    await app.factory(Note).create({ title: 'a', pinned: true });
    await app.factory(Note).create({ title: 'b', pinned: false });
    expect(await app.services.pins.count()).toBe(1);
  });
});
```

## Between plugins

- **Export a type and a service, not tables.** `src/index.ts` is the public surface: another plugin imports `NoteService` from `bieberkit-plugin-notes`, and reads it from `ctx.services`. A deep import (`bieberkit-plugin-notes/src/...`) is `BK_BOUNDARY_PLUGIN`.
- **Declare the dependency**: `requires: { users: '^1' }`. The resolver orders the boot so that a plugin starts after what it requires, and refuses a missing or conflicting one before anything is written.
- **Add a field to someone else's entity** with `extends: { 'users.User': { ... } }`: the value is stored in a table of your plugin.
- **Contract changes** (a renamed permission, event or setting key) are breaking: they follow expand and contract (`bieberkit-migrations`) and a major version.

## Where tables come from

Your entity tables are in the **migrations of the project that installs the plugin** (`bieberkit migrate:make add-notes`). Framework tables of your own (`bk_*`, for state the plugin owns) come from `migrations` steps in the definition: ordered, versioned, each one DDL statement on MySQL, and never a drop in a step that is not a `contract` step.

## Publish

`pnpm build` in the plugin, then the maintainer publishes it (`pnpm publish` is the maintainer's action). Another project runs `bieberkit add bieberkit-plugin-notes`. Do not publish from an agent session.
