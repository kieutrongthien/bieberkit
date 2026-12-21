/**
 * BieberKit
 *
 * @file        docs-site/astro.config.mjs
 * @description The configuration of the documentation site: Starlight, the sidebar over the generated pages, and the llms.txt of the site (ADR 0006).
 * @author      Bieber Kieu <kieutrongthien@gmail.com>
 * @copyright   Copyright (c) 2026 Bieber Kieu
 * @license     Apache-2.0
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightLlmsTxt from 'starlight-llms-txt';

// The pages under guides/, reference/, decisions/ and releases/ are made from docs/ by tools/docs-site.ts and are not committed.
export default defineConfig({
  site: 'https://docs.bieberkit.dev',
  integrations: [
    starlight({
      title: 'BieberKit',
      description: 'An open-source TypeScript framework for management-style web apps and APIs.',
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/kieutrongthien/bieberkit' }],
      editLink: { baseUrl: 'https://github.com/kieutrongthien/bieberkit/edit/main/docs/' },
      plugins: [
        starlightLlmsTxt({
          projectName: 'BieberKit',
          description: 'The documentation of BieberKit, a TypeScript framework for management-style web apps and APIs.',
        }),
      ],
      sidebar: [
        { label: 'Start', items: [{ slug: 'getting-started' }] },
        { label: 'Guides', items: [{ autogenerate: { directory: 'guides' } }] },
        { label: 'Reference', items: [{ autogenerate: { directory: 'reference' } }] },
        { label: 'Decisions', collapsed: true, items: [{ autogenerate: { directory: 'decisions' } }] },
        { label: 'Releases', collapsed: true, items: [{ autogenerate: { directory: 'releases' } }] },
      ],
    }),
  ],
});
