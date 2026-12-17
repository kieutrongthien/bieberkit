---
'@bieberkit/data': minor
---

<!--
  BieberKit

  @file        .changeset/outbox-realtime-target.md
  @description Records that an event can name the person a realtime signal is for, and that the outbox gets one nullable column.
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

`emitEvent` takes `realtime: { toUser }`, which makes the event a realtime signal for that person only (RT-01, ADR 0059). `signalOf` and `RealtimeSignal` turn an outbox row into the signal, which never holds the payload. `bk_outbox` gets one nullable column, `realtime_user_id`, through an expand step: a project that exists runs the migrate role as usual and needs no change in its code.
