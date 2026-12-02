---
'@bieberkit/content': minor
'@bieberkit/server': minor
'@bieberkit/testing': minor
'@bieberkit/admin-antd': minor
'@bieberkit/plugin-pages': minor
'bieberkit': minor
'create-bieberkit': minor
---

<!--
  BieberKit

  @file        .changeset/plugin-content-registry.md
  @description Records custom block registration across server, admin and public site.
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

Register plugin content blocks through `definePlugin`. Export portable definitions at `./content`. The server validates saved publications using those definitions, and generated admin and site applications use them for previews and rendering.
