---
'@bieberkit/queue': minor
---

<!--
  BieberKit

  @file        .changeset/queue-realtime-signals.md
  @description Records the realtime signal sender and source of the queue, and the Valkey transport that carries them.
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

`withSignals`, `SignalSender` and `SignalSource` send a realtime signal for each outbox row after the queue took it, and `registerOutbox` takes a `signals` option (RT-02, ADR 0059). `createValkeyRealtime` in `@bieberkit/queue/redis` carries the signals on a pub/sub channel and never fails the dispatcher. Nothing changes for a project that does not pass `signals`.
