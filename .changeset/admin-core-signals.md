---
'@bieberkit/admin-core': minor
---

<!--
  BieberKit

  @file        .changeset/admin-core-signals.md
  @description Records the client of realtime signals of the admin.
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

`openSignals`, `openSignalsFor` and `keysOf` read the stream of `/api/v1/events` over `EventSource` and say which queries a signal makes stale (RT-02, RT-03). `Meta` has `realtime?: boolean`. A stream that the server refuses is not opened again, so the polls stay on.
