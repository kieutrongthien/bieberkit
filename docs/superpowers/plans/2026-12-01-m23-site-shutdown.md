<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-01-m23-site-shutdown.md
  @description Plans the production public site readiness and shutdown lifecycle.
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

# M2.3 public site shutdown

- Status: Done on 2026-12-01

- [x] Reproduce immediate listener close and an incorrect exit code with a built site and a held upstream request.
- [x] Verify host, port, socket, TLS and shutdown timeout parsing and reject an invalid port.
- [x] Add the generated Nitro entry with the five-second readiness delay and a bounded shutdown. Shorten the Caddy health check interval for the site.
- [x] Build a fresh site, check readiness and both exit paths with real sockets, and rerun the site performance check.
- [x] Run the repository verification gates and record the results.
