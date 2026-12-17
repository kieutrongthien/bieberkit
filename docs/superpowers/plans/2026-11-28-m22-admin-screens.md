<!--
  BieberKit

  @file        docs/superpowers/plans/2026-11-28-m22-admin-screens.md
  @description Plan of the screens of the base plugins (UI-27 to UI-32), executed inline with the delegation of the maintainer.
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

# Admin screens of the base plugins Implementation Plan

- Status: Done on 2026-11-28

**Goal:** UI-27 to UI-32, each in its plugin, as `docs/modules/admin-screens.md` says.

**Global constraints:** MOD-19 layout; UI-34 to UI-36; `en`, `vi`, `zh`; 360 px; axe in light and dark; no `any`; file headers. Run only the tests of what changed, never the whole suite. No push, no merge, no `.github/` edit.

**Review focus:** a person without a permission sees no entry and no action; a refusal shows its text and fix; a list pages with the cursor; nothing scrolls sideways at 360 px; a secret is never shown.

- [ ] 1. Shared pieces: `useAdminSearch`, `useRefusal`, `Refusal`, `DataList`, `useCursorList` (tests first), and the browser test file with its helpers.
- [ ] 2. Users (UI-27): `lib/` calls with tests, list, create and invite, a person with its tabs.
- [ ] 3. Roles (UI-28): admin entry of the plugin, list, role with permissions, members.
- [ ] 4. Settings (UI-29): groups, controls by type, secrets, export, import.
- [ ] 5. Notifications (UI-30): inbox, unread count, preferences, send.
- [ ] 6. Media (UI-31): the limits route (test first), the library.
- [ ] 7. Audit log (UI-32): entries, an entry, export, holds.
- [ ] 8. Documents, changeset, roadmap; affected tests and static checks.
