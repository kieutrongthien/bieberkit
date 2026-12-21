---
'bieberkit': minor
---

<!--
  BieberKit

  @file        .changeset/check-outbound.md
  @description Changeset: bieberkit check reports a raw fetch or HTTP client in the server of a project (SEC-06).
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

`bieberkit check` has a rule `outbound` (`BK_OUTBOUND_RAW`): in `apps/server/`, a call to `fetch`, a `node:http` or `node:https` request and an import of an HTTP client library are errors, because they do not go through `http.fetch`, which refuses private, loopback and metadata addresses (SEC-06). A fixed address of the project's own may stay with `// bieberkit-ignore BK_OUTBOUND_RAW: <why>`. A project that has such calls fails `bieberkit check` after this release.

A second rule, `tenant-sql` (`BK_SQL_NO_TENANT`, a warning), reports a raw statement that names the table of an entity with `tenant: true` and not the tenant, because raw SQL does not pass the tenant filter of the ORM (DATA-09).
