<!--
  BieberKit

  @file        plugins/webhooks/README.md
  @description Explains what the webhooks plugin sends, how a receiver checks a delivery, and what guards the calls.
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

# @bieberkit/plugin-webhooks

Sends the events of a tenant to URLs that its administrators choose: a signed POST of JSON, retried with a growing wait, with a log of every attempt.

- In the admin it gives the screen at `/webhooks`, through its export `./admin`: the endpoints, a dialog that shows the signing secret once, and the log of deliveries. React and Ant Design are optional peers, so a server installs it without them.
- Each call carries `X-BieberKit-Signature: t=<unix seconds>,v1=<hex>`, the HMAC-SHA256 of `<t>.<body>` with the secret of the endpoint. A receiver checks it with `verifySignature` of this package, or with any HMAC library, and refuses a time older than five minutes. `X-BieberKit-Delivery` is the same on every attempt, so a receiver can deduplicate by it.
- Calls go through the guarded `http.fetch`: a private address is refused, and a redirect is not followed. A URL must be `https`. `WEBHOOKS_ALLOW_HOSTS` lists the hosts that may be private, and may be called over `http`.
- The log is kept for 30 days: the setting `webhooks.retention-days`, from `WEBHOOKS_RETENTION_DAYS` until it is stored.
- Needs a queue that gives an event to several jobs (Q-06, ADR 0062).
- Design: [docs/modules/webhooks.md](../../docs/modules/webhooks.md).

## License

Apache License 2.0. Copyright 2026 Bieber Kieu.
