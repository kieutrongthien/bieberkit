/**
 * cms
 *
 * @file        apps/server/src/seed.ts
 * @description Seeds the starter data of the project.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import type { ServiceRegistry } from '@bieberkit/core';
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
