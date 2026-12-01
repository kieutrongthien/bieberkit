<!--
  BieberKit

  @file        plugins/redirects/README.md
  @description Explains how to manage public site redirects.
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

# Public site redirects

In the admin, open **Redirects** and enter a public source path, including its locale prefix. Select an HTTP status and supply an internal path or HTTP URL as the destination. To retire a path, select 410 and leave the destination empty.

Projects made with `--site` include this plugin. The generated site looks up rules before rendering and uses the policy cache tag to invalidate cached HTML when a rule changes. See ADR 0052.
