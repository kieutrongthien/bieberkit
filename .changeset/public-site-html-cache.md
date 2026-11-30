---
'create-bieberkit': patch
'@bieberkit/plugin-settings': patch
---

<!--
  BieberKit

  @file        .changeset/public-site-html-cache.md
  @description Records tagged public HTML caching and policy purges.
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

Serve tagged published HTML with shared cache headers after a successful site policy read. Setting changes invalidate the policy tag through the outbox. Generated tests exercise the Start route with a visitor cookie, and the public proxy sends private cache headers on API responses.
