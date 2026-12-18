---
'@bieberkit/plugin-webhooks': minor
---

<!--
  BieberKit

  @file        .changeset/webhooks-plugin.md
  @description Records the new webhooks plugin.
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

`@bieberkit/plugin-webhooks` delivers the events of a tenant to endpoints that its administrators choose (WH-01 to WH-03, ADR 0062): a signed POST of JSON with `X-BieberKit-Signature`, 8 attempts with a wait from 10 s doubling to an hour, a log row for each attempt, a secret that is encrypted and shown once, the guarded `http.fetch` (a private address is refused and a redirect is not followed), and `verifySignature` for plugins of inbound providers. It adds the admin screen at `/webhooks`, the tables `bk_webhook_endpoints` and `bk_webhook_deliveries`, and the keys `WEBHOOKS_ALLOW_HOSTS` and `WEBHOOKS_TIMEOUT_MS`.
