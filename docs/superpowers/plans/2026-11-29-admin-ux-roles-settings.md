<!--
  BieberKit

  @file        docs/superpowers/plans/2026-11-29-admin-ux-roles-settings.md
  @description Implementation plan of slice 4 of the admin UX overhaul: the Roles and Settings screens.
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

# Admin UX, slice 4: Roles and Settings

- Status: Done on 2026-11-29

**Goal:** the screens of Roles and Settings look and behave like the Users pilot, with no code as their main text.

**Spec:** `docs/modules/admin-ux.md` (approved on 2026-11-28): R2 to R7, the rows Roles and Settings of "Screens", "Backend" 1. UI-28, UI-29, UI-39, UI-40.

## Global constraints

- All changes of shared parts are additions (UI-38). `definePlugin` and `defineEntity` do not change.
- en, vi and zh for every new text (UI-05). AA in light, dark and at 360 px (UI-07, UI-16).
- No change of authentication, authorization or tenant rules.
- Run only the tests of what changed; of the end-to-end tests, only the cases of UI-28, UI-29 and of the import.

## Review focus

- A role of another tenant is not counted in `memberCount`.
- A save of several settings where one is refused: the others are saved, the refused one stays in the form with its reason.
- A secret that was not typed is not sent.
- A built-in role: only the rule of the second factor can be changed (ROL-06).
- A permission that no part labels still reads as words.

## Tasks

- [x] **1. `memberCount` in the list of roles.** `plugins/roles/src/routes/shared.ts` (`rolesOf`, one grouped query), schema in `read.ts`. Test in `plugins/roles/src/index.test.ts`: each role of the list has its count, 0 without holders, and holders in another tenant are not counted.
- [x] **2. `FileDrop`** in `@bieberkit/admin-antd`: `FileDrop({ label, choose, accept?, multiple?, onFiles })`; the import wizard uses it. Markup test: the input is reached by its label and takes `accept` and `multiple`.
- [x] **3. Roles.** `PageHeader`, empty and error states; columns name, areas, members, rules. `PermissionPicker` with names, a search, "all of this module" and a count. A built-in role, and a role that the person may not change, reads as text. `SaveBar` for a change, `Technical` for the codes. Reasons of a refused member in words. Pure functions in `lib/roles.ts` with tests: `areasOf`, `matching`.
- [x] **4. Settings.** One page, a `FormSection` for each group with its help, one `SaveBar`, "Changed" and reset only for a stored value, keys in `Technical`, choices by their labels, the import as `FileDrop` with its review. `lib/settings.ts`: `pendingOf(settings, drafts)` with tests.
- [x] **5. Verify:** unit tests of the changed packages, `check`, `check:api`, typecheck, lint, format, size budget; the end-to-end cases of UI-28 and UI-29, changed with the screens and with a check that no code is visible text; screenshots looked at. Changesets, spec UI-28 and UI-29, API reports.
