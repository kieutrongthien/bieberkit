<!--
  BieberKit

  @file        docs/superpowers/plans/2026-11-28-admin-ux-slices-1-2.md
  @description Plan of the first two slices of the admin overhaul: the light default with the frame, and the Users pilot with the shared parts.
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

# Admin UX, slices 1 and 2

- Status: Done on 2026-11-28

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. This session executes it, without subagents, and stops after task 6.

**Goal:** The admin opens light with a choice of appearance and a frame that fits a phone, and the Users screens show the quality of the whole overhaul.

**Architecture:** `tokens` decides the mode from the default and the choice. The frame of `admin-antd` keeps the choice and the language in the menu of the account. The shared parts live in `admin-antd` and are exported; the Users screens use only exported parts.

**Tech Stack:** Ant Design 6, React 19.2, TanStack Router and Query, Vitest (static markup for parts), Playwright with axe.

**Spec:** `docs/modules/admin-ux.md`

## Global Constraints

- No new dependency. Initial JavaScript of the admin at most 400 kB compressed.
- WCAG 2.2 AA in light, dark and at 360 px. No sideways scroll at 360 px.
- Every text in en, vi and zh with the same keys and placeholders. Texts of a plugin begin with its short name.
- Additions only to the API of `admin-antd`. `definePlugin`, `defineEntity` and `defineAdminPlugin` do not change. No change to authentication or authorization.
- A first-party plugin uses only exports of `admin-antd`.

## Review Focus

1. A browser that refuses `localStorage`: the admin opens, and the choice is forgotten (task 2).
2. A code that no part labels, such as a permission of a plugin of a project: words, never an empty cell (task 4).
3. A long name or email: cut with an ellipsis in the header of a page and in a row, no sideways scroll (tasks 3, 6).
4. A person who may read users and may not manage them: no row action and no edit that the server would refuse (task 5).
5. A call that fails while a list is shown: the error with a retry, and the rows are not replaced by "empty" (task 3).

---

### Task 1: Light by default, both palettes in the CSS

**Files:** `packages/tokens/src/{theme,compile,index}.ts`, `theme.test.ts`; spec UI-06.

**Produces:** `type AppearanceChoice = 'light' | 'dark' | 'system'`; `resolveMode(theme: Theme, choice: AppearanceChoice | undefined, systemPrefersDark: boolean): 'light' | 'dark'`.

- [ ] Tests: `DEFAULT_THEME.darkMode === 'light'`; `resolveMode` (no choice follows `modeOf`; `system` follows the system; a choice wins over `darkMode: 'dark'`); `cssVariables` of every `darkMode` has `:root[data-theme="dark"]` and `:root[data-theme="light"]`, and only `auto` has the media query. See them fail.
- [ ] Implement, see them pass, API report, changeset (`tokens` minor; a project keeps the old behaviour with `darkMode: 'auto'`), commit.

### Task 2: The frame

**Files:** create `admin-antd/src/lib/appearance.ts` (+ test); `app/App.tsx`, `shell/{Gate,GoTo}.tsx`, `app/app.css`, `components/icons.tsx` (`inbox`, `send`); `admin-core/src/messages/{en,vi,zh}.ts`; `plugins/notifications` (menu icons; label of the entity "Sent notifications" in three languages); `e2e/slots.spec.ts`; create `e2e/frame.spec.ts`; spec UI-24.

**Produces:** `savedAppearance(): AppearanceChoice | undefined`, `saveAppearance(choice)`, storage key `bk-admin-appearance`. `<html data-theme>` is the resolved mode.

- [ ] Unit test: a storage that throws gives `undefined` and does not throw; a stored word that is no choice gives `undefined`.
- [ ] e2e: `R1 a person chooses Dark, Light and System in the menu of the account, and a reload keeps it` (asserts `html[data-theme]`); `R6 at 360 px the header is one row` (header height at most 64) `and nothing scrolls sideways`. The language case of `slots.spec` chooses in the menu of the account.
- [ ] Implement: the menu of the account has the groups Language and Appearance; the header loses the language select; on a phone the account (initials only) and the icon-only box to go to a page are in the header.
- [ ] Tests, changesets, commit.

### Task 3: Shared parts

**Files:** create in `admin-antd/src/components/`: `PageHeader.tsx`, `EmptyState.tsx`, `StatusBadge.tsx`, `PersonCell.tsx`, `FilterBar.tsx`, `FormSection.tsx`, `SaveBar.tsx`, `When.tsx`, `Technical.tsx`; `lib/useConfirm.ts`, `lib/useLeaveGuard.ts` (taken from `FormScreen`), `lib/relative.ts` (+ test); change `DataList.tsx`, `screens/PluginPage.tsx`, `index.ts`, `app.css`; test `components/parts.test.ts`.

**Produces:**

```ts
PageHeader({ title: string; description?: string; back?: { to: string; label: string }; badge?: ReactNode; actions?: ReactNode })
EmptyState({ title: string; text?: string; action?: ReactNode })
StatusBadge({ tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'; children: ReactNode })
PersonCell({ name: string; secondary?: ReactNode; size?: 'default' | 'large' })
FilterBar({ search?: { label: string; value: string; onChange(value: string): void }; filters?: readonly FilterChoice[]; extra?: ReactNode })
interface FilterChoice { key: string; label: string; value: string | undefined; options: readonly { value: string; label: string }[]; onChange(value: string | undefined): void }
FormSection({ title: string; description?: string; children: ReactNode })
SaveBar({ dirty: boolean; busy?: boolean; onSave(): void; onDiscard(): void })   // uses useLeaveGuard(dirty)
When({ at: string })
Technical({ items: readonly { label: string; value: string }[] })
useConfirm(): (question: { title: string; text?: string; confirm: string; danger?: boolean }) => Promise<boolean>
relativeOf(instant: string, now: number, locale: string): string
DataList adds: rowActions?(row: T): readonly RowAction[]; error?: unknown; onRetry?(): void
interface RowAction { key: string; label: string; danger?: boolean; onSelect(): void }
```

A `PageHeader` tells `PluginPage` to leave out its own title, so a page has one `h1`.

- [ ] Static markup tests: `PageHeader` has one `h1`; `StatusBadge` has the text beside a dot that is hidden from a screen reader; `When` is a `<time datetime>` with the exact date; `Technical` is a closed `details`; `DataList` with an error shows the refusal and a retry, not the empty text; with no rows shows the empty state. `relativeOf`: seconds, minutes, hours, days, and a future instant, in `en` and `vi`.
- [ ] Implement, tests, API report, changeset, commit.

### Task 4: Labels of codes

**Files:** create `admin-antd/src/lib/codes.ts` (+ test), export `useCodeLabel`; verbs in `admin-core/src/messages/*`; `codes.permission.*` and `codes.module.*` in the messages of the six plugins; create `tools/code-labels.test.ts`.

**Produces:** `type CodeKind = 'permission' | 'module' | 'audit' | 'entity' | 'value'`; `useCodeLabel(): (kind: CodeKind, code: string) => string`; pure `codeLabel(sources, kind, code)` with `sources = { texts, entities, locale, verb(name): string | undefined }`. Key: `<plugin>.codes.<kind>.<code>`.

- [ ] Tests: a written label wins; a permission of an entity uses the label of the entity and the verb; an unknown one becomes words ("Ticket note: create"); never empty. `tools/code-labels.test.ts`: every permission of the catalog of a project with the six base plugins has a label in en, vi and zh.
- [ ] Implement, tests, changesets, commit.

### Task 5: The Users screens

**Files:** `plugins/users/src/admin/{pages/PeopleList,pages/PersonDetail,components/NewPerson,tabs/Person*}.tsx`, `messages/*`, `lib/*` where logic is new (+ test); `e2e/base-screens.spec.ts`.

- [ ] Change the UI-27 cases first: one `h1` that is the name on the detail; filter by typing; the row menu opens a person; delete asks in a dialog that names them; the permissions tab shows labels and no code that the API gives (R2).
- [ ] List: `PageHeader` with "Add a person"; `FilterBar` (search, state, role; sort as `extra`); columns person (`PersonCell`), state (`StatusBadge`), roles, second factor, last sign in (`When`); `rowActions`: open, and what the person may do (disable, enable, send the invitation or the password link); empty and error states.
- [ ] Detail: `PageHeader` (back, name, state, the usual action and a menu); tabs; Profile in `FormSection`s with `SaveBar`; the dangerous actions in a section of their own with `useConfirm`; the id in `Technical`.
- [ ] Add a person: drawer with sections, the buttons at its foot.
- [ ] Roles, groups, sessions, permissions: readable lists with empty states; permissions grouped by module with `useCodeLabel`; a condition says "Limited", its JSON in `Technical`.
- [ ] Tests, changeset, commit.

### Task 6: Verify the pilot and stop

- [ ] Unit tests of the changed packages; `check`, `typecheck`, `lint`, format, `check:api`, `check-admin-size`.
- [ ] e2e: `frame`, `base-screens`, `accessibility`, `slots`, `identity`, `account`, `admin`, `screens` on Chromium.
- [ ] Screenshots of the Users screens in light, dark and 360 px, looked at one by one.
- [ ] Spec UI-27 and UI-39/UI-40 as built. Repack the review project and start it. **Stop for the review of the maintainer.**
