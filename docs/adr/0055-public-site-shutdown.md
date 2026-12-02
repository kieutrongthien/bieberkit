<!--
  BieberKit

  @file        docs/adr/0055-public-site-shutdown.md
  @description Defines readiness and graceful shutdown for the generated production site.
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

# 0055. Drain the public site before closing its listener

- Status: Proposed
- Date: 2026-12-01
- Requirements: §19.4, §19.7, DEP-03, P8, P9

## Context

The pinned Nitro Node preset starts closing the listener immediately on SIGTERM and returns exit code zero even when it forcibly closes requests. The generated site must first report unready so that Caddy can stop sending traffic. It must report a timeout to the orchestrator.

## Decision

Use a generated Nitro bundler entry with Nitro's existing Node HTTP adapter. Keep the same Node startup command, one process, Nitro's public assets and the TanStack request handler. The entry owns SIGTERM and SIGINT. During the five-second drain delay, `/health` returns 503 with `Cache-Control: no-store`. Caddy checks site health every two seconds. The entry then closes the listener, lets active responses finish, runs Nitro's close hook and exits with status zero. It forcibly terminates with status one if the shutdown deadline is reached. The default deadline is twenty seconds after the drain delay.

Read server environment settings through core. Keep `NITRO_HOST`, `NITRO_PORT`, their `HOST` and `PORT` fallbacks, `NITRO_UNIX_SOCKET`, the Nitro TLS variables, and the existing `SERVER_SHUTDOWN_TIMEOUT` in seconds. Development retains the Vite server.

The launcher pins `srvx@1.0.8`, the Node HTTP adapter already used by the workspace's pinned Nitro, as a direct build dependency of the generated site. UnJS and srvx contributors maintain it under MIT. Nitro bundles the launcher into the deployable server.

Nitro's middleware-only preset was considered. It needs a separate distributed launcher and changes the project's startup command.

## Evidence

The pre-change production build returned no HTTP response to a health probe sent 100 ms after SIGTERM. With an upstream request held open and a one-second shutdown deadline, exit code was zero in both runs.

A fresh production build returned a non-cacheable 503 to the health probe in both runs. A request held across the listener close received its 404 and the process exited with code 0 after 5.36 seconds. The second run held the request past the one-second test deadline. Its connection closed and the process exited with code 1 after 6.01 seconds. The digest-pinned, read-only runtime container also returned 503 on SIGTERM and exited with code 0 with Node as PID 1. The generated app passed TypeScript and the two published routes passed Lighthouse again.

## References

- [Nitro Node runtime](https://nitro.build/deploy/runtimes/node)
- [Nitro build configuration](https://nitro.build/config/build)
