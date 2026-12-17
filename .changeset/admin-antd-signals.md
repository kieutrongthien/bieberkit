---
'@bieberkit/admin-antd': minor
---

<!--
  BieberKit

  @file        .changeset/admin-antd-signals.md
  @description Records the realtime provider of the admin.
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

The admin opens one stream of signals when the metadata says that the server has one, and makes the lists and rows of an entity stale when a signal names it. `useRealtimeUp()` tells a screen that polls to stop while the stream is open, and `useSignals(listener)` calls a listener for each signal (RT-03). After a lost stream or a `reset` every active query is read again.
