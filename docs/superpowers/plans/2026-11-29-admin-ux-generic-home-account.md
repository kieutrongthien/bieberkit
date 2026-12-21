<!--
  BieberKit

  @file        docs/superpowers/plans/2026-11-29-admin-ux-generic-home-account.md
  @description Implementation plan of slice 7 of the admin UX overhaul: the generic list and form, the home page, the sign in screens and My account.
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

# Admin UX, slice 7: generic screens, home, sign in and My account

- Status: Done on 2026-11-29

**Goal:** the entities of a project get the same screens as the base plugins, the home page says what the person can do, and signing in and "My account" are ready for a customer.

**Spec:** `docs/modules/admin-ux.md`: R2 to R7, "The frame" (home, names of lists) and the rows "Generic list and form" and "Sign in ... My account". UI-03, UI-11, UI-17, UI-24, UI-40.

## Global constraints

- The filters, saved views, bulk actions, export, import, drafts and conflicts of the generic screens stay.
- Titles that name a screen stay as they are ("Welcome", "New Account", "Edit Account"), so that tests of a project keep finding them.
- Changes of shared parts are additions. No change of authentication: the sign in screens change how they look, not what they send.
- en, vi and zh for every new text.

## Review focus

- A field, a choice or a move that nothing labels reads as words, and a project can write its own.
- A value is written as a person reads it: a date, a time, money, yes or no; an id only where there is no name.
- Leaving a form with changes asks once, and a save does not ask.
- A block of the home page that fails leaves the others, and a person sees only what they may.

## Tasks

- [x] **1. Words of an entity.** `fieldName` and `cellText` in `@bieberkit/admin-antd` with tests: the name of a field (`<plugin>.codes.field.<entity>.<key>`, else words), and a value as text. Generic list, cards, filters, form, lines and related rows use them.
- [x] **2. Generic list.** `PageHeader`, empty, error with retry, a delete that names the record.
- [x] **3. Generic form.** `PageHeader` with the way back and the name of the record, sections, `SaveBar` for a change.
- [x] **4. Home.** A greeting, what the person can add, and the blocks of `users`, `audit-log` and `media`; no tiles of the menu. The list of `notifications.Notification` is "Sent notifications".
- [x] **5. Sign in and My account.** A rule of the password that is met or not as it is typed; a wrong current password at its field; My account in sections.
- [x] **6. Verify:** unit tests, static checks, the end-to-end specs that touch these screens, screenshots looked at, spec, changesets.
