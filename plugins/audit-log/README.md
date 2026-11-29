<!--
  BieberKit

  @file        plugins/audit-log/README.md
  @description Overview of the @bieberkit/plugin-audit-log plugin.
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

# @bieberkit/plugin-audit-log

Read access to the audit log of the application: who did what, when, with the filters of an investigation.

- In the admin it gives the log at `/audit-log` (filters, an entry with its data, export, holds) and the history of a record, as a tab of its detail for a person with `audit-log.read`, through its export `./admin` (UI-34). React and Ant Design are optional peers, so a server installs it without them.
- A first-party plugin of the `blank` template (spec section 12). It is a dependency of the project and is never copied into it (PLG-01).
- Status: in progress (M1.8). The design is in [the specification](../../docs/spec/SPEC.md) and in [docs/modules/plugins.md](../../docs/modules/plugins.md).
- Options: the most entries of one export is the setting `audit-log.export.max-rows`. Until an administrator stores it, `AUDIT_LOG_EXPORT_MAX_ROWS` holds.

## License

Apache License 2.0. Copyright 2026 Bieber Kieu.
