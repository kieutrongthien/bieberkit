---
'@bieberkit/http': minor
---

<!--
  BieberKit

  @file        .changeset/http-meta-realtime.md
  @description Records the realtime flag of the metadata answer.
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

`/api/v1/_meta` has a `realtime` boolean, `true` when the server sends signals on `/api/v1/events` and `false` when it does not, so the admin knows whether to listen or to poll (RT-03). `registerMeta` takes `realtime` in its options, and the published schema holds the property. `schemaVersion` stays 2: an answer without it is read as `false`.
