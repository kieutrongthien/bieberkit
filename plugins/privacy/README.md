<!--
  BieberKit

  @file        plugins/privacy/README.md
  @description Describes the visitor consent API, the retention job and the data subject requests of the privacy plugin.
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

# @bieberkit/plugin-privacy

Records analytics and marketing consent by purpose, source and time. The browser can read or withdraw its choices through the same-origin API. Generated sites configure their optional scripts in `apps/site/src/optional-scripts.ts`. See ADR 0051.

It also runs the retention rules of the entities (the job `privacy.retention`, every day) and keeps the data subject requests of a tenant: `GET/POST /api/v1/privacy/requests` and the moves `start`, `complete` and `reject`, with the screen `/privacy-requests` in the admin. An access request writes a JSON file with the data of the person, and a deletion request anonymizes it when it is completed. The permissions are `privacy.requests.read` and `privacy.requests.manage`, and the setting `privacy.request.due-days` is the days to answer. To make `bieberkit check` refuse a `pii` field that has no `retention`, give the plugin `{ requireRetention: true }`. See ADR 0064 and `docs/modules/privacy.md`.

## License

Apache License 2.0. Copyright 2026 Bieber Kieu.
