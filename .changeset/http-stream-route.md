---
'@bieberkit/http': minor
---

<!--
  BieberKit

  @file        .changeset/http-stream-route.md
  @description Records the streaming route of the HTTP server, the base of the realtime stream.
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

`HttpServer.stream({ url, handler })` adds a long-lived `GET` on an exact path, such as a stream of Server-Sent Events (RT-01, ADR 0059). It goes through the stages of the pipeline, sends its headers when the handler opens it, reports a client that leaves, and is ended by `stop()` so that a shutdown does not wait for it. Nothing changes for a project that does not use it.
