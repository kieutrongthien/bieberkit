---
'@bieberkit/http': minor
---

<!--
  BieberKit

  @file        .changeset/http-realtime-hub.md
  @description Records the realtime hub of the HTTP package: the stream of signals at /api/v1/events.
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

`createRealtimeHub` makes the stream `GET /api/v1/events` (RT-01 to RT-05, ADR 0059). It sends a person the signals of the entities that they may read in their tenant, with the right checked again for each signal, and the signals that are meant for them, and never the payload. It sends a ping every 25 s, limits the streams for each person and for the process, and tells every stream to go, with a retry hint, when the server stops. Without a source it answers `404 REALTIME_OFF`.
