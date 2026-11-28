<!--
  BieberKit

  @file        plugins/media/README.md
  @description Overview of the @bieberkit/plugin-media plugin.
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

# @bieberkit/plugin-media

Media records for files in the storage: a name, a type, a size and a state, confirmed after the upload.

- In the admin it gives the library at `/media` (folders, upload, preview, filters, description, move, download, delete) and the control of every file and image field, through its export `./admin` (UI-34). React and Ant Design are optional peers, so a server installs it without them.
- `GET /api/v1/media/limits` (`media.upload`) says the largest file, the types, the quota and what the tenant holds.
- Known gap: in a project with `tenancy.mode: 'single'` the media routes answer `DATA_TENANT_REQUIRED` ([docs/modules/admin-screens.md](../../docs/modules/admin-screens.md)).
- A first-party plugin of the `blank` template (spec section 12). It is a dependency of the project and is never copied into it (PLG-01).
- Status: in progress (M1.8). The design is in [the specification](../../docs/spec/SPEC.md) and in [docs/modules/plugins.md](../../docs/modules/plugins.md).

## License

Apache License 2.0. Copyright 2026 Bieber Kieu.
