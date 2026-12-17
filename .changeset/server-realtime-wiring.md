---
'@bieberkit/server': minor
---

<!--
  BieberKit

  @file        .changeset/server-realtime-wiring.md
  @description Records the realtime wiring of the server: Valkey source in the web role, signals in the worker role.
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

With `REDIS_URL` set, the worker role sends a realtime signal after the queue took each outbox row, the web role serves the stream at `/api/v1/events` from a Valkey subscription, and the stream is told to go before the server stops (RT-02, RT-05, ADR 0059). Without `REDIS_URL` nothing changes except that the route answers `404 REALTIME_OFF` and the metadata says `realtime: false`.
