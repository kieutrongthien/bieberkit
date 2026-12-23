<!--
  BieberKit

  @file        skills/bieberkit-plugins/references/admin-part.md
  @description Reference of the admin part of a plugin: the slots, the hooks of a screen, the texts and a compiled admin part.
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

# The admin part of a plugin

`src/admin/index.ts` says what the plugin adds to the admin. The build reads it in Node.js, so it imports no screen and no style at the top: each screen is loaded with `import()` when it is drawn. Screens of the project itself, which belong to no plugin, go in `apps/admin/src/part.ts` (an admin part named `app`).

```text
admin/
├── index.ts       defineAdminPlugin: the slots, and no screen
├── pages/         whole screens: pages, pages without a session, sign in, gates, replaced lists and forms
├── tabs/          tabs of a record and of "My account"
├── fields/        controls of fields
├── components/    smaller pieces: header actions, notices, home blocks, what screens share, with CSS modules
├── lib/           no user interface: calls, rules and hooks, with their tests
└── messages/      en.ts, vi.ts, zh.ts
```

```text
// plugins/notes/src/admin/index.ts: the file that `bieberkit make:plugin` writes (the admin has its own tsconfig, with the DOM and JSX)
import { defineAdminPlugin } from '@bieberkit/admin-core';
import type { AdminPart, AdminView } from '@bieberkit/admin-core';

const part: AdminPart<AdminView> = defineAdminPlugin({
  name: 'bieberkit-plugin-notes',
  menu: [{ page: '/notes', group: 'content' }],
  pages: [
    {
      path: '/notes',
      title: 'notes.title',
      permission: 'notes.read',
      load: () => import('./pages/NotesPage.tsx'),
    },
  ],
  messages: {
    en: () => import('./messages/en.ts'),
    vi: () => import('./messages/vi.ts'),
    zh: () => import('./messages/zh.ts'),
  },
});

export default part;
```

A page is a React component that is the default export of its file:

```text
// plugins/notes/src/admin/pages/NotesPage.tsx
import { useAdminClient, useMeta, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Alert, Skeleton, Table } from 'antd';
import type { JSX } from 'react';

export default function NotesPage(): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const entity = useMeta()?.entities.find((candidate) => candidate.name === 'notes.Note');
  const notes = useQuery({
    queryKey: ['notes', 'list'],
    queryFn: async () => (entity === undefined ? null : client.list(entity, { pageSize: 25, sort: 'title' })),
    enabled: entity !== undefined,
  });
  if (notes.isError) return <Alert type="error" showIcon title={notes.error.message} />;
  if (notes.data === undefined || notes.data === null) return <Skeleton active />;
  return <Table rowKey={(row) => String(row['id'])} columns={[{ title: text('notes.title'), dataIndex: 'title' }]} dataSource={notes.data.rows.map((row) => ({ ...row }))} pagination={false} />;
}
```

## The slots (a closed list)

| Key             | Adds                                                  | The component gets                              |
| --------------- | ----------------------------------------------------- | ----------------------------------------------- |
| `menu`          | An entry of the menu for a page of this plugin        |                                                 |
| `pages`         | A page after sign in, at one segment such as `/notes` | nothing                                         |
| `headerActions` | A button in the header                                | nothing                                         |
| `notices`       | A notice over the frame                               | `NoticeProps`: `close`                          |
| `recordTabs`    | A tab on the detail of an entity, or of all with `*`  | `RecordTabProps`: `entity`, `id`, `row`         |
| `fields`        | The control of every field with a given widget        | `FieldProps`: `field`, `value`, `onChange`, ... |
| `homeBlocks`    | A block of the home page                              | nothing                                         |
| `accountTabs`   | A tab of "My account"                                 | nothing                                         |
| `publicPages`   | A page that opens without a session                   | nothing                                         |
| `signIn`        | The sign in (the `users` plugin gives it)             | `SignInProps`: `onSignedIn`                     |
| `gates`         | A screen in place of the admin while `needed` says so | `GateProps`: `onDone`, `onSignOut`              |
| `screens`       | A replacement of a generic list or form               | `ScreenProps`: `entity`, `row`                  |

A field uses your control when the entity names its widget: `f.int().admin({ widget: 'rating' })` with `fields: [{ id: 'rating', widget: 'rating', load }]`. The generic list, detail and form of every entity with an API exist already (`api`, `admin: { title, list, icon }`): write a screen only for what they do not do.

## What a screen can use (from `@bieberkit/admin-antd`)

`useAdminClient()` (the API client with the session; `client.request(method, path, { body })` calls your own routes; a refusal is an `AdminApiError` with a stable `code`), `useMeta()`, `useSession()`, `useCan(permission)`, `useLanguage()`, `useText()`, `useAdminNavigate()`, `useAdminAddress()`, `<AdminLink>`, `useNotice()`, `useAdminSearch()`, `<DataList>`, `useCursorList()` with `<Pager>`, `useAction()`, `<Refusal>`. From `@bieberkit/admin-core`: `listOf()`, `queryOf()`, `AdminApiError`.

## Rules

- **Permissions** hide what a person may not use; the server stays the authority: every route checks its own permission.
- **Texts**: keys begin with the short name and a dot (`notes.title`), `text('notes.count', { count })`. English is the reference; each language of the admin (`en`, `vi`, `zh`) needs the same keys, or the build stops.
- **Draw with Ant Design**, so the project `theme` changes your screens too. Own styles: a CSS module (`*.module.css`) and the variables of the theme (`var(--bk-color-border)`). Data: `@tanstack/react-query`: the admin has one cache.
- A screen works at 360 px and meets WCAG 2.2 AA. A page has one segment of address; what is open on it goes in the query (`/notes?note=<id>`).
- React, Ant Design and the shell are **optional peer dependencies** of the plugin: a server installs it without them. Keep the dev versions equal to those of `apps/admin` (`BK_ADMIN_TWO_COPIES`).
- A screen that throws shows a message in its own place and leaves the rest of the admin.
- Reach another plugin through what its package exports, never its files.

## When the build stops

`pnpm build` and `pnpm dev` name the plugin and list all problems of its part at once (`BK_ADMIN_PART_INVALID`): a key that is no slot; an address that is not one segment, is of the shell (`/account`, `/ext`) or is taken; an id used twice; two plugins with texts and one short name; two controls for one widget; a menu entry with no page; no sign in, or two; a missing text.
