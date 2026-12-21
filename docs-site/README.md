<!--
  BieberKit

  @file        docs-site/README.md
  @description How the documentation site is made from docs/, built and hosted (ADR 0006).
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

# The documentation site

Starlight (Astro), as ADR 0006 decided. The source is `docs/`: `tools/docs-site.ts` writes the pages of the site into `src/content/docs/` (`guides/`, `reference/`, `decisions/`, `releases/`, not committed) with a title and a description in the front matter and links that lead to the pages of the site. Written by hand and committed: `index.md`, `getting-started.md`, the configuration and the content collection.

## Commands

- `pnpm docs:site` makes the pages and builds the static site in `docs-site/dist`, with the search index (Pagefind) and `llms.txt`.
- `pnpm --filter @bieberkit/docs-site site:dev` serves it while you write.
- `pnpm test tools/docs-site.test.ts` checks the pages and that each link between them leads to a page.

## Hosting

Cloudflare Pages with its Git integration (ADR 0006), so there is no workflow and no token in the repository. The settings on the host: build command `pnpm install --frozen-lockfile && pnpm docs:site`, output folder `docs-site/dist`, Node.js 24. The account and the domain are the maintainer's. `site` in `astro.config.mjs` is the address to change when the domain is chosen.

## Not yet

Versions of the docs (`starlight-versions`) wait for the first release that has an older one to keep, and Vietnamese and Chinese wait for translations (ADR 0006).
