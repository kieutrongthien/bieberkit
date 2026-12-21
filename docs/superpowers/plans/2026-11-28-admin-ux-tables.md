<!--
  BieberKit

  @file        docs/superpowers/plans/2026-11-28-admin-ux-tables.md
  @description Plan of the advanced table of the admin and its first use, on the Users pilot.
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

# Admin UX, the advanced table

- Status: Done on 2026-11-28

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. This session executes it, without subagents, and stops after task 4 for the review of the maintainer.

**Goal:** Sort, columns, saved views, choice of rows with bulk actions, and CSV export, on every table that wants them, shown first on Users.

**Architecture:** The rules of a table are pure functions in `admin-antd/src/lib` with unit tests. Parts beside `DataList` draw them. A screen keeps its filters and passes the state down. No change of the server.

**Spec:** `docs/modules/admin-ux.md`, "Tables"

## Global Constraints

Those of the plan of slices 1 and 2. All additions to the API of `admin-antd`; no new dependency; initial JavaScript at most 400 kB.

## Review Focus

1. A kept layout that names a column which is gone, or lacks a new one: the new column shows, nothing breaks (task 2).
2. A stored text that is no layout or no view, and a storage that refuses: the defaults, no error (task 2).
3. A bulk action where some rows are refused: each is named with the reason of the server, and the others are done (tasks 2, 3).
4. A cell that begins with `=`: escaped in the file (task 1).
5. A choice of rows that stays after the filters change would act on rows that are not in view: it is cleared (tasks 2, 3).

---

### Task 1: A CSV file that a spreadsheet reads

**Files:** `admin-core/src/lists.ts` (+ test): `csvFileOf(columns, rows): string`, the text of `csvOf` after a byte order mark. `admin-antd` `ListScreen` uses it.

- [ ] Test: starts with U+FEFF, keeps Vietnamese and Chinese, escapes `=1+1`. See it fail, implement, changeset, commit as a fix of its own.

### Task 2: The rules of a table

**Files:** create `admin-antd/src/lib/{table,views,bulk,export}.ts` with tests.

**Produces:** `TableLayout { visible: Record<string, boolean>; order: string[]; density: 'comfortable' | 'compact'; pageSize: number }`; `arrange(columns, layout)` (every column in order, the first stays first), `shown(columns, layout)`, `moved(columns, layout, key, step)`, `toggled(columns, layout, key)`, `layoutOf(text | null)`; `TableView { name; filters: Record<string, string>; sort?: string }` with `viewsOf(storage, key)`, `withView(views, view)`, `withoutView(views, name)`; `chosenAfter(chosen, pageRows, keys, rowKey)`; `runForEach(rows, task, nameOf): Promise<{ done: number; failed: { name; message }[] }>`; `readAll(read page, limit): Promise<{ rows; truncated }>`.

- [ ] Tests for each, see them fail, implement.

### Task 3: The parts

**Files:** `components/{TableSettings,SavedViews,ExportButton,SelectionBar,BulkResult}.tsx`, `lib/{useTableLayout,useSelection}.ts`, changes to `DataList` (layout, sort, selection, sticky header, sort select on a phone) and `Pager` (rows a page), texts in three languages, `index.ts`.

- [ ] Static markup tests: a hidden column is not drawn and the order is that of the layout; a sortable column has a control and another has none; the selection bar says how many and has the clear button; the bulk result names each refusal.
- [ ] Implement, API report, changeset, commit.

### Task 4: Users, verify and stop

**Files:** `plugins/users/src/admin/{pages/PeopleList.tsx,components/BulkDialogs.tsx,lib/*}`, messages; `e2e/base-screens.spec.ts`.

- [ ] e2e first: sort by a header changes the order; a hidden column stays hidden after a reload; a saved view brings back its filters; two chosen people are disabled and the answer says so; the export downloads a CSV with a byte order mark and the chosen people; at 360 px a card can be chosen.
- [ ] Implement, then every check, every e2e, screenshots looked at, spec, review project. **Stop.**
