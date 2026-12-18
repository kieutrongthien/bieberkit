---
'@bieberkit/server': minor
---

<!--
  BieberKit

  @file        .changeset/server-search-index.md
  @description Records the search change of one package.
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

The server makes the table of the search with the other steps (run `bieberkit migrate` to get it), starts the job `search.index` for each entity that has a searchable string, email or text, and registers the service `search`. Rows that exist before the upgrade are indexed by `reindex`.
