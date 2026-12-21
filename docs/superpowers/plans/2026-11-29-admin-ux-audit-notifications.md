<!--
  BieberKit

  @file        docs/superpowers/plans/2026-11-29-admin-ux-audit-notifications.md
  @description Implementation plan of slice 5 of the admin UX overhaul: the Audit log and Notifications screens.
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

# Admin UX, slice 5: Audit log and Notifications

- Status: Done on 2026-11-29

**Goal:** an entry of the audit log reads as a sentence and the screens of notifications are ready for a customer.

**Spec:** `docs/modules/admin-ux.md`: R2 to R7 and the rows Audit log and Notifications of "Screens". UI-30, UI-32, UI-39, UI-40.

## Global constraints

- All changes of shared parts are additions (UI-38). No change of the API, of authentication or of authorization.
- en, vi and zh for every new text. A code, a key or an id is never the main text (UI-39).
- A person without `users.read` gives the id of an actor under "More filters", as today.
- Only the tests of what changed run; of the end-to-end tests, only UI-30 and UI-32.

## Review focus

- An action that nothing labels, and an action of an entity of a project, still read as a sentence.
- A secret setting shows no value. An id is only in "Technical details".
- An entry without an actor says "System", and a refused sign in "Someone".
- A link of a notification is shown only when it is safe to follow (SEC-01).

## Tasks

- [x] **1. Labels.** `writtenLabel` and `useWrittenLabel` in `@bieberkit/admin-antd`; the name of an entity from the metadata for the kind `entity`; `FilterChoice.searchable`. A guard in `tools/code-labels.test.ts`: every action that the framework and the base plugins record has a written label in en, vi and zh, and so has each kind of record.
- [x] **2. Audit log.** `lib/sentence.ts` (phrase, name of the record, rows of before and after, days, periods) with tests. Entries by day as sentences; filters by person, action, kind of record and period, ids under "More filters"; one export with a choice of format; the detail with facts, a table of changes and "Technical details"; holds and the history tab in words.
- [x] **3. Notifications.** Inbox with level, unread mark, time as `When` and an empty state; the bell shows the last ones; send in sections with a preview, category and link under "More"; preferences as a table of switches.
- [x] **4. Verify:** unit tests of what changed, static checks, UI-30 and UI-32 with a check that no code is text, screenshots looked at, spec, changesets.
