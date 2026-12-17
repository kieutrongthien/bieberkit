---
'@bieberkit/server': patch
---

<!--
  BieberKit

  @file        .changeset/config-read-again-same-millisecond.md
  @description Records that the project config is read again after an edit in the same millisecond.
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

`loadProject` and `loadConfig` read `bieberkit.config.ts` again after an edit that falls in the same millisecond as the previous write. The module address now carries a hash of the file instead of its time, so a process that edits and reloads the config (for example `bieberkit plugin add` followed by `remove` in one process) no longer sees the old config.
