/**
 * BieberKit
 *
 * @file        packages/create/src/scaffold/template-index.ts
 * @description Bundled starter definitions generated from the templates directory (§12).
 * @author      Bieber Kieu <kieutrongthien@gmail.com>
 * @generated   pnpm manifests:write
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

import type { Template } from './templates.ts';

export const BUILTIN_TEMPLATES: Readonly<Record<string, Template>> = {
  blank: {
    name: 'blank',
    description: 'The shared base of every management app.',
    plugins: [
      '@bieberkit/plugin-users',
      '@bieberkit/plugin-roles',
      '@bieberkit/plugin-settings',
      '@bieberkit/plugin-audit-log',
      '@bieberkit/plugin-notifications',
      '@bieberkit/plugin-media',
    ],
    seeds: 'the administrator account (USERS_ADMIN_EMAIL and USERS_ADMIN_PASSWORD) and the base roles admin and staff',
  },
  cms: {
    name: 'cms',
    description: 'An editorial site with localized drafts, published pages and articles.',
    site: true,
    siteTheme: '@bieberkit/plugin-theme',
    plugins: [
      '@bieberkit/plugin-users',
      '@bieberkit/plugin-roles',
      '@bieberkit/plugin-settings',
      '@bieberkit/plugin-audit-log',
      '@bieberkit/plugin-notifications',
      '@bieberkit/plugin-media',
      '@bieberkit/plugin-pages',
      '@bieberkit/plugin-redirects',
      '@bieberkit/plugin-categories',
      '@bieberkit/plugin-tags',
      '@bieberkit/plugin-menus',
      '@bieberkit/plugin-seo',
      '@bieberkit/plugin-theme',
    ],
    adminMenu: [
      {
        id: 'content',
        items: ['pages', 'categories', 'tags', 'menus', 'seo', 'redirects', 'media'],
      },
    ],
    seeds: 'the administrator account, a published homepage, a sample article and the main menu',
    seed: "import type { ServiceRegistry } from '@bieberkit/core';\nimport { seedMainMenu } from '@bieberkit/plugin-menus';\nimport { seedPublication } from '@bieberkit/plugin-pages';\n\nconst home = {\n  kind: 'page',\n  locale: 'en',\n  slug: 'home',\n  title: 'Welcome to your CMS',\n  excerpt: 'Publish pages and articles for your readers.',\n  document: { version: 1, blocks: [\n    { type: 'paragraph', content: [{ text: 'Use the admin to write, preview and publish your own content.' }] },\n    { type: 'cta', label: 'Read the sample article', href: '/en/sample-post' },\n    { type: 'cta', label: 'Back to top', href: '#top' },\n  ] },\n} as const;\n\nconst article = {\n  kind: 'article',\n  locale: 'en',\n  slug: 'sample-post',\n  title: 'Your first article',\n  excerpt: 'Create a draft, preview it, then publish it when it is ready.',\n  document: { version: 1, blocks: [\n    { type: 'paragraph', content: [{ text: 'Each language has its own draft, title and URL.' }] },\n    { type: 'quote', content: [{ text: 'Publish a draft when you are ready to share it.' }] },\n    { type: 'cta', label: 'Back to top', href: '#top' },\n  ] },\n} as const;\n\nexport default async function seed(services: ServiceRegistry): Promise<void> {\n  for (const publication of [home, article]) await seedPublication(services, publication);\n  await seedMainMenu(services.database, 'en', [\n    { label: 'Home', href: '/en/' },\n    { label: 'Sample article', href: '/en/sample-post' },\n  ]);\n}\n",
  },
};
