<!--
  BieberKit

  @file        plugins/notifications/README.md
  @description Overview of the @bieberkit/plugin-notifications plugin.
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

# @bieberkit/plugin-notifications

Notifications for a user: a title, a text and a read time, with the read-own permission.

- In the admin it gives the inbox at `/inbox` with its count in the header, the preferences, and sending from a button of the list of sent notifications (a person who may send and not read that list has it in the inbox), through its export `./admin` (UI-34). React and Ant Design are optional peers, so a server installs it without them.
- In a request that names a tenant, recipients are people of the tenant (`NOTIFICATIONS_RECIPIENT_UNKNOWN`), and the support list reaches no row, ADR 0042.
- A first-party plugin of the `blank` template (spec section 12). It is a dependency of the project and is never copied into it (PLG-01).
- Status: in progress (M1.8). The design is in [the specification](../../docs/spec/SPEC.md) and in [docs/modules/plugins.md](../../docs/modules/plugins.md).
- Options: the days that a read notification is kept (`notifications.retention-days`, from `NOTIFICATIONS_RETENTION_DAYS` until it is stored), and whether notifications may go by email at all (`notifications.channels.mail`, on).

## License

Apache License 2.0. Copyright 2026 Bieber Kieu.
