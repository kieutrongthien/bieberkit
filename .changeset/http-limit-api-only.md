---
'@bieberkit/http': patch
---

<!--
  BieberKit

  @file        .changeset/http-limit-api-only.md
  @description The limit per person counts the routes of the API only, so the files of the admin that a page loads do not use it up.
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

A person who opened the admin and moved between screens could meet `429 Too Many Requests` on a page, because every script and style of the admin counted against 600 requests a minute. They now count for the address only (1200 a minute).
