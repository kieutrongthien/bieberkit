<!--
  BieberKit

  @file        docs/modules/admin-ux.md
  @description Module spec of the overhaul of the admin screens: a light default, one page frame, no codes on screen, and what changes on each screen.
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

# Admin UX overhaul

- Packages: `@bieberkit/tokens`, `@bieberkit/admin-antd`, the admin part of each plugin
- Layer: product
- Spec sections: UI-03, UI-06, UI-07, UI-16, UI-23, UI-24, UI-27 to UI-32, UI-36, UI-38, section 18.1
- Status: **Approved by the maintainer on 2026-11-28.**

## Purpose

The admin must be ready to hand to the customers of a project, whatever their trade. Today the screens work, but they speak the language of a developer, each is laid out in its own way, and basic parts are missing.

- **Not in this work:** a new identity (the frame, the folder tabs, the palette and the font of ADR 0039 stay), a new UI library, the public site, new features of the plugins.
- **It fails if:** it looks better but passes the size budget or loses WCAG 2.2 AA, if the admin part of a plugin that exists stops building, or if a developer can no longer find the code behind a name.

## Approaches

| Approach                                                                                                      | For                                      | Against                                                      |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------ |
| A. Redo each plugin by itself                                                                                 | Fast first result                        | The plugins drift apart; a plugin of a project gains nothing |
| B. Build every shared part first, then apply them                                                             | Consistent                               | Parts are designed with no real screen; a long wait to judge |
| **C. Redo Users completely, take the shared parts from it, review in the browser, then do the rest** (picked) | Quality is judged early on a real screen | One stop to wait for the review                              |

Chosen by the maintainer on 2026-11-28, with the identity of today ("A" of the visual directions).

## Requirements

- **R1 Light by default.** `darkMode` of the default theme is `light`. A person chooses Light, Dark or System in the menu of the account; the browser keeps the choice (`localStorage`, key `bk-admin-appearance`). The choice wins over `theme.darkMode`, which is the default of the project. The CSS variables carry both palettes under `data-theme`, whatever the default.
- **R2 No code is the main text.** A permission, a setting key, an audit action, an entity name, an id or a checksum is never shown as the name of a thing. It is in a "Technical details" part that is closed, or in a tooltip. A value of a choice (`en`, `invite`) has a label.
- **R3 One page frame.** A page has one `h1`, an optional sentence under it, its main action at the right of the title, and for a detail a link back and its state beside the title. A detail does not show the title of the list above its own.
- **R4 Four states.** Each list and each screen has: loading (a skeleton of its own shape), empty (what it is for, and the next action when the person may do it), error (what failed, with retry) and closed (no permission).
- **R5 Actions answer.** A destructive action asks first and names the object. Each action says that it worked or why not. A form with changes shows a bar with Save and Discard, and warns before leaving (UI-17).
- **R6 Phone.** At 360 px the header is one row, nothing scrolls sideways, an empty field of a card is not drawn, and the filters open in a drawer.
- **R7 Unchanged rules.** UI-07 (AA, also hover and pressed), UI-05 (en, vi, zh), UI-36, the budget of section 18.1 (initial JavaScript at most 400 kB; 330.5 kB today).

## Shared parts

They go in `@bieberkit/admin-antd` and are exported, so that a plugin of a project looks the same (UI-38). All are additions: the props that exist keep their meaning. The exact signatures are fixed in the plan of the Users slice and tracked by the API report.

| Part           | What it does                                                                                                                     |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `PageHeader`   | A screen declares title, sentence, back link, state and actions; the shell draws them in place of its own title (R3)             |
| `DataList`     | Adds: a menu of the row, error with retry, a skeleton of a table, the empty state                                                |
| `FilterBar`    | Search while typing, filters, "Clear", the count of active filters, a drawer on a phone. A filter may bring a control of its own |
| `EmptyState`   | Picture, title, sentence, next action                                                                                            |
| `StatusBadge`  | A tone (neutral, info, success, warning, danger) with a dot and a text, so color is not the only sign                            |
| `PersonCell`   | Initials, name and a second line                                                                                                 |
| `FormSection`  | Title and help on the left, controls on the right; one column when narrow                                                        |
| `SaveBar`      | The bar of R5                                                                                                                    |
| `useConfirm`   | The question of R5                                                                                                               |
| `Technical`    | The closed part of R2, with a button that copies                                                                                 |
| `When`         | "5 minutes ago", with the exact date and time on hover and for a screen reader                                                   |
| `FileDrop`     | Drop files or choose them, with the limits in words                                                                              |
| `useCodeLabel` | The label of a code (below)                                                                                                      |

### Labels of codes

A plugin writes the labels in its own messages, in each language: `<plugin>.codes.<kind>.<code>`, for example `crm.codes.permission.crm.ticket.close`. The kinds are `permission`, `module`, `audit`, `entity` and `value`. `useCodeLabel` looks through the texts of every part. With no label it makes one: for a permission, the label of the entity from the metadata with a standard verb (`read`, `create`, `update`, `delete`, `write`, `manage`) that the library translates; else the code as words ("Ticket note: create"). A made label is the fallback of a plugin of a project; every code of the base plugins has a written one. The codes of `@bieberkit/auth`, which has no admin part, are written by the plugins that show them. `definePlugin` and `defineEntity` do not change.

## Tables

Chosen by the maintainer on 2026-11-28, after the first review of the Users pilot. One table for every screen: `DataList` and parts beside it, all additions.

- **Sort** by the header of a column that the API can sort by; on a phone, by a select. A column that the API cannot sort by has no control.
- **Columns:** show, hide and move them; two densities; 20, 50 or 100 rows a page; the header stays in view. The browser keeps the layout of each person for each table (`bk-table:<user>:<table>`). The first column cannot be hidden or moved.
- **Saved views:** the filters and the sort under a name, kept in the browser.
- **Choice of rows,** also across pages, with a bar of the actions that apply to them. An action runs for each row that takes it and answers what was done and, for each row that was refused, why. A change of the filters clears the choice.
- **Export** to Excel or CSV of every row that matches the filters or of the chosen rows, with every column that the person may read. The server makes the file in the worker, with its limits and its entry in the audit log (IO-01, IO-05, PERF-05; `docs/modules/transfer.md`).
- **Import** is a work of its own (IO-02, IO-03, RT-01), with a design that the maintainer approves before it is built: the maintainer chose the whole of the spec. Until then no table has an import button.

For Users: filters of state, role, verified email and when added; bulk disable, enable, invitation, a role and delete; export.

The generic list takes the same table and the same bar:

- **Search** by `q` when the entity has `searchable` fields, and `/` takes the focus to it. An entity without one opens "More filters" with `/`.
- **Filters in the bar:** the first four fields that offer a choice (`oneOf`, a state, yes or no, a relation). Every field that the API filters by is under "More filters", with its conditions, and what is set there is a tag that names its values: a record by its title, a choice by its label. A condition takes the place of the one with the same field and operator. A day of a date and time is the whole day of the person, from midnight to midnight in the zone of the browser.
- **Address:** the filters, the search, the sort and the page. Another filter is a new entry of the history, and another page replaces the entry. A form goes back to the address that the list opened it from.
- **Depth:** pages reach the first 10,000 rows, as far as the API reads by page, and beyond them the list says to filter.

## The frame

- The header holds the breadcrumb, the box that goes to a page, the buttons of plugins and the bell. The language moves into the menu of the account, next to the appearance (R1).
- On a phone: one row with the menu button, the place, search, bell and account.
- Each entry of the menu has an icon of its own.
- The generic list of `notifications.Notification` is named "Sent notifications", so that it is not read as a second inbox.
- Home: no second copy of the menu as large tiles. A greeting, the actions that the person may take, and the blocks of plugins: people (users), the last changes (audit log), the space used (media). They use the slot `homeBlocks`.

## Screens

| Screen                                                           | Changes                                                                                                                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Users (pilot)                                                    | List: avatar with name and email, colored state, roles, last sign in as `When`, menu of the row. Detail: one header with state and actions, sections in place of a lone form, the dangerous actions apart. Add a person: a drawer with grouped fields. Sessions, groups and permissions as readable lists                                      |
| Roles                                                            | List with the areas that each role opens (from its permissions) and the number of members. Permissions grouped by module with a name and a search, "all of this module", and a count of chosen ones. A built-in role reads as text, not as faded boxes                                                                                         |
| Settings                                                         | Groups as sections with a title and help. One `SaveBar` for the page in place of a button on each row. "Changed" shows only where a value is not the default, with reset. The key is in `Technical`. Import is a drop zone with a review of the changes                                                                                        |
| Audit log                                                        | A sentence for each entry ("Olivia added a user"), with the name of the record where the data of the entry holds it, grouped by day. Filters: person by name, kind of action by label, kind of record, a period with presets; the ids under "More filters". The detail shows before and after as a table. One "Export" with a choice of format |
| Notifications                                                    | Inbox with level, unread mark, time as `When`, and a real empty state. The bell shows the last ones. Send: sections, a preview of the message, the category and the link under "More". Preferences as a table of switches                                                                                                                      |
| Media                                                            | A grid of thumbnails with a list view, folders as a side column, `FileDrop` over the whole library with the progress of each file, choice of files to move or delete (one call for each, with the answer for each). Detail: preview, the facts in words, alternative text first; the checksum in `Technical`                                   |
| Generic list and form                                            | The same page frame, filter bar, states, sections and save bar, so that the entities of a project get all of this. Their filters, saved views, bulk actions and export stay                                                                                                                                                                    |
| Sign in, forgotten and reset password, second factor, My account | The identity stays. Clear errors by the field, show password, a strength rule as the person types; "My account" in sections                                                                                                                                                                                                                    |

## Backend

The screens use the API that there is. Two additive changes are expected, each with its tests:

1. The list of roles gives `memberCount` (the detail gives it today).
2. A thumbnail needs an address for each file of the grid without one call for each. The plan of the Media slice measures it and adds a field or a batch call.

Anything else that a screen turns out to need is added to this spec before it is built. No change to authentication, authorization or tenant rules: where a screen needs a name that the person may not read (a person in a filter without `users.read`), it shows what it shows today.

## Order of work

1. Light by default, the appearance choice and the frame.
2. The Users pilot with the shared parts it needs. **Stop: the maintainer reviews it in the browser.**
3. Import and export: its own design, then the engine and its screens, first on Users.
4. Roles and Settings.
5. Audit log and Notifications.
6. Media.
7. Generic list and form, home, the sign in screens and "My account".
8. A last pass over every screen: light, dark, 360 px, the three languages.

Each slice is its own plan, commits and changesets on `feat/admin-ux`.

## What a project that exists sees

- A project that sets no `darkMode` opens in light, also where the system is dark. `darkMode: 'auto'` keeps the behaviour of before.
- The admin part of a plugin keeps building. It gets the new look of the shared parts; the new parts are there to use.
- Tests of a project that find things by a text of a base screen can need new texts.

## Spec changes

UI-06 (`darkMode` is the default of the project, the person chooses; the default theme is light), UI-24 (what the header and the menu of the account hold), new UI-39 (R2 and the labels of codes) and UI-40 (R3 to R6), UI-27 to UI-32 where a screen gains a task or a view. Each lands with the slice that builds it.

## Tests

| What        | Proof                                                                                                           |
| ----------- | --------------------------------------------------------------------------------------------------------------- |
| R1          | `tokens` tests; an e2e case that chooses each appearance and reloads                                            |
| R2          | An e2e check on each base screen: no permission, setting key or audit action that the API gives is visible text |
| Labels      | Every code of the base plugins has a label in en, vi and zh                                                     |
| R3, R4      | Unit tests of the shared parts; e2e cases of the empty and error states                                         |
| R5          | e2e: confirm, the save bar, leaving with changes                                                                |
| R6, R7      | `checkScreen` (axe in light, dark and 360 px, no sideways scroll) on every screen; `check-admin-size`           |
| Each screen | The UI-27 to UI-32 cases, changed with the screen, with no task lost                                            |

## Open questions

None.
