<!--
  BieberKit

  @file        plugins/theme/README.md
  @description Explains how the CMS starter uses the default public site theme.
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

# CMS site theme

The CMS starter uses this theme for published pages and articles. The layout renders the project title, an optional menu and the page content. The call-to-action and quote renderers retain the content renderer’s links, inline formatting and attribution.

The generated site imports `SiteLayout` and `blockComponents` from `@bieberkit/plugin-theme/site` and loads `@bieberkit/plugin-theme/site.css` as a stylesheet. To use a different theme, update the generated site’s `src/theme.tsx`. The stored documents can stay as they are.
