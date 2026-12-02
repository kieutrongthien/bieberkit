/**
 * BieberKit
 *
 * @file        templates/cms/template.ts
 * @description Defines the CMS starter and its seed for the homepage, article and menu (§12).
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

import type { Template } from '../../packages/create/src/scaffold/templates.ts';
import { blank } from '../blank/template.ts';

export const cms: Template = {
  name: 'cms',
  description: 'An editorial site with localized drafts, published pages and articles.',
  site: true,
  siteTheme: '@bieberkit/plugin-theme',
  plugins: [
    ...blank.plugins,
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
  seed: `import type { ServiceRegistry } from '@bieberkit/core';
import { seedMainMenu } from '@bieberkit/plugin-menus';
import { seedPublication } from '@bieberkit/plugin-pages';

const home = {
  kind: 'page',
  locale: 'en',
  slug: 'home',
  title: 'Welcome to your CMS',
  excerpt: 'Publish pages and articles for your readers.',
  document: { version: 1, blocks: [
    { type: 'paragraph', content: [{ text: 'Use the admin to write, preview and publish your own content.' }] },
    { type: 'cta', label: 'Read the sample article', href: '/en/sample-post' },
    { type: 'cta', label: 'Back to top', href: '#top' },
  ] },
} as const;

const article = {
  kind: 'article',
  locale: 'en',
  slug: 'sample-post',
  title: 'Your first article',
  excerpt: 'Create a draft, preview it, then publish it when it is ready.',
  document: { version: 1, blocks: [
    { type: 'paragraph', content: [{ text: 'Each language has its own draft, title and URL.' }] },
    { type: 'quote', content: [{ text: 'Publish a draft when you are ready to share it.' }] },
    { type: 'cta', label: 'Back to top', href: '#top' },
  ] },
} as const;

export default async function seed(services: ServiceRegistry): Promise<void> {
  for (const publication of [home, article]) await seedPublication(services, publication);
  await seedMainMenu(services.database, 'en', [
    { label: 'Home', href: '/en/' },
    { label: 'Sample article', href: '/en/sample-post' },
  ]);
}
`,
};
