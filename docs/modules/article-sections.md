<!--
  BieberKit

  @file        docs/modules/article-sections.md
  @description Defines public related articles and comments loaded behind Suspense.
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

# Streamed article sections

- Requirements: SITE-10, SITE-11, SITE-13, SITE-18, API-10
- Packages: `@bieberkit/plugin-pages`, `create-bieberkit`

Published articles expose a lightweight marker in `pages.content`. The renderer loads related articles and public comments independently after reading the core composition response. A public section read is tied to a published slug and locale. Related links point to other published articles in the same locale. The public comment feed contains comments that an editor explicitly published for that translation, with public text and an optional display name.

The generated site starts the two reads before rendering the article and places each result behind its own Suspense boundary. The header, title, main document and section fallbacks can reach the browser first. A failed section read leaves the article usable. Document-only pages keep the React stream's boundary placement markers and skip loading the Start client bundle.

Write operations enqueue the public content purge alongside stored changes. The section reads use the public site client without visitor credentials. A draft preview displays only the draft content with its existing private response policy.

Coverage exercises both section responses, their public fields and the order of the shell, fallbacks and sections in a generated Nitro build.
