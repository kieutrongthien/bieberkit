---
'@bieberkit/core': minor
'@bieberkit/http': minor
'@bieberkit/server': minor
'create-bieberkit': minor
---

<!--
  BieberKit

  @file        .changeset/public-site-service-auth.md
  @description Records service authentication for requests from the generated site.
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

Authenticate site-to-API requests with `SITE_SERVICE_TOKEN` on internal connections. Use the verified visitor IP for API rate limits and forward the visitor session without granting permissions to the service token.

Existing deployments should share the token between web and site and apply the generated proxy header rules and trusted proxy configuration. Set `SITE_URL` and `SITE_REVALIDATE_SECRET` in the web environment as shown in the production example.
