---
'@bieberkit/queue': patch
---

<!--
  BieberKit

  @file        .changeset/queue-realtime-subscribe-later.md
  @description Records the fix of a realtime subscription that Valkey refused at the start.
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

The source of realtime signals no longer gives up when Valkey cannot be reached as the web role starts: it logs a warning and subscribes when the connection is ready (RT-02).
