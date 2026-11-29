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
- Options: the largest file, the allowed types, the quota of each tenant, how long a file may wait for its upload, the copies of pictures and the record of private downloads are settings of the group `media`. Until an administrator stores one in the admin, its variable (`MEDIA_*`) holds, and a reset goes back to it.
- Image variants (SEO-08): set `MEDIA_IMAGE_WIDTHS` (such as `320,640,1280`) and `MEDIA_IMAGE_FORMAT` (`webp` or `avif`), and add `sharp` to the server (run `pnpm add sharp` in `apps/server`). The worker makes the copies after an upload; `?width=` serves one that was made. Files uploaded before have none.
- `GET /api/v1/media/limits` (`media.upload`) says the largest file, the types, the quota and what the tenant holds.
- The files are those of a tenant. A project with `tenancy.mode: 'single'` has one default tenant, so they need no header there (CFG-11).
- A first-party plugin of the `blank` template (spec section 12). It is a dependency of the project and is never copied into it (PLG-01).
- Status: in progress (M1.8). The design is in [the specification](../../docs/spec/SPEC.md) and in [docs/modules/plugins.md](../../docs/modules/plugins.md).

## License

Apache License 2.0. Copyright 2026 Bieber Kieu.
