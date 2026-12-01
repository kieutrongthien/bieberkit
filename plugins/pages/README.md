<!--
  BieberKit

  @file        plugins/pages/README.md
  @description Explains how to publish localized pages and articles.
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

# Localized pages and articles

Use **Publications** in the admin to create a page or article, load a locale and save its draft. Publish the draft when its content is ready. A draft can be opened on the public site with its private preview link.

Leaving the slug empty derives it from the title. Publishing assigns a distinct slug in each locale, and a change to a published slug creates a permanent redirect from the former path. Use `home` as the slug of a locale homepage.

New projects made with `--site` include the pages and redirects plugins. The pages plugin contributes published content, language links and separate sitemap listings for pages and articles. See ADR 0053.
