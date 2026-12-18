---
'@bieberkit/http': patch
---

<!--
  BieberKit

  @file        .changeset/http-realtime-single-tenant.md
  @description Records the fix of the tenant of a realtime stream in a project with one tenant.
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

The realtime stream of a project with one tenant is of the default tenant, as its events are. A stream that named none matched no event, so nobody was told anything in such a project (RT-01).
