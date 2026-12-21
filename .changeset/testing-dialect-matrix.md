---
'@bieberkit/testing': minor
---

<!--
  BieberKit

  @file        .changeset/testing-dialect-matrix.md
  @description Records the dialect switch, the generated permission tests and actingWith of the testing package.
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

`createTestApp` opens its database with the new `openTestDatabase`: SQLite by default, or a database on the PostgreSQL or MySQL server when `BK_TEST_DIALECT=postgres|mysql`, so a whole suite can run on each dialect with no edit. `describeEntityPermissions` registers the permission and tenant matrix of `@bieberkit/auth/testing` for each entity that has a generated API, and `TestApp.actingWith(user, permissions)` calls as a user who holds exactly the permissions given (TST-04).
