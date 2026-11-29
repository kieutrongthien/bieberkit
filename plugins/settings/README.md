<!--
  BieberKit

  @file        plugins/settings/README.md
  @description Overview of the @bieberkit/plugin-settings plugin.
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

# @bieberkit/plugin-settings

Settings stored in the database: a key and a value, read and changed through the API and the admin.

- The settings of the group `appearance` name the admin and give it a logo, a main color, a language and light or dark while the server runs, over `admin.brand` and `theme` of the config (UI-33).
- In the admin it gives the settings at `/settings`: one group at a time with a search, a control for each type, reset, export, and import with a dry run, through its export `./admin` (UI-34). React and Ant Design are optional peers, so a server installs it without them.
- With `settings.system` it gives the page `/system`: what the server runs on, whether its services answer, the plugins, the variables without their secrets, and a test of the mail (SET-08).
- A first-party plugin of the `blank` template (spec section 12). It is a dependency of the project and is never copied into it (PLG-01).
- Status: in progress (M1.8). The design is in [the specification](../../docs/spec/SPEC.md) and in [docs/modules/plugins.md](../../docs/modules/plugins.md).

## License

Apache License 2.0. Copyright 2026 Bieber Kieu.
