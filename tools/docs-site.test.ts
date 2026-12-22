/**
 * BieberKit
 *
 * @file        tools/docs-site.test.ts
 * @description Checks the pages that the documentation site is made of: each has a title, and each link between pages leads to a page (spec section 22.1, ADR 0006).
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

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pageOf, siteContent } from './lib/docs-site.ts';

const ROOT = join(import.meta.dirname, '..');
const generated = siteContent(ROOT);
const CONTENT = 'docs-site/src/content/docs';

/** The addresses that the site has: the generated pages and the ones that are written by hand. */
function addresses(): Set<string> {
  const found = new Set<string>();
  const add = (path: string): void => {
    const slug = path.slice(CONTENT.length + 1).replace(/\.md$/, '');
    found.add(slug === 'index' ? '/' : `/${slug}/`);
  };
  for (const page of generated) add(page.path);
  for (const file of readdirSync(join(ROOT, CONTENT)).filter((name) => name.endsWith('.md'))) add(`${CONTENT}/${file}`);
  return found;
}

describe('22.1 the documentation site is made from docs/', () => {
  it('22.1 gives each generated page a title and a description in its front matter, before the header of the file', () => {
    for (const page of generated) {
      expect(page.content.startsWith('---\ntitle: "')).toBe(true);
    }
    expect(generated.length).toBeGreaterThan(100);
  });

  it('22.1 takes the first heading for the title, and does not repeat it in the page', () => {
    const page = pageOf('<!--\n  @description About it.\n-->\n\n# The core\n\nText.\n', 'core', new Map());
    expect(page).toBe('---\ntitle: "The core"\ndescription: "About it."\n---\nText.\n');
  });

  it('22.1 turns a link to another doc into the address of its page, and keeps the fragment', () => {
    const pages = new Map([['core.md', '/reference/core/']]);
    expect(
      pageOf('# T\n\nSee [core](../modules/core.md#errors) and [out](https://example.com/x.md).\n', 't', pages),
    ).toContain('See [core](/reference/core/#errors) and [out](https://example.com/x.md).');
  });

  // While BieberKit is in beta, the tag `latest` is an empty placeholder. Releases and decisions are history, and the
  // specification says what the command is from 1.0 on.
  it('22.1 makes a project with the beta tag on every page that a person follows', () => {
    const followed = generated.filter(
      (page) => /\/(guides|reference)\//.test(page.path) && !page.path.endsWith('/specification.md'),
    );
    const hand = readdirSync(join(ROOT, CONTENT))
      .filter((name) => name.endsWith('.md'))
      .map((name) => ({ path: `${CONTENT}/${name}`, content: readFileSync(join(ROOT, CONTENT, name), 'utf8') }));
    const wrong = [...followed, ...hand]
      .filter((page) => /pnpm create bieberkit(?!@beta)/.test(page.content))
      .map((page) => page.path);
    expect(wrong).toEqual([]);
  });

  it('22.1 every link of a page to another page leads to a page that the site has', () => {
    const known = addresses();
    const broken: string[] = [];
    const hand = readdirSync(join(ROOT, CONTENT))
      .filter((name) => name.endsWith('.md'))
      .map((name) => ({ path: `${CONTENT}/${name}`, content: readFileSync(join(ROOT, CONTENT, name), 'utf8') }));
    for (const page of [...generated, ...hand]) {
      for (const match of page.content.matchAll(/\]\((\/[^)#\s]*)/g)) {
        const target = match[1] ?? '';
        if (!known.has(target)) broken.push(`${page.path} -> ${target}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('22.1 has the pages that the sidebar names', () => {
    for (const folder of ['guides', 'reference', 'decisions', 'releases']) {
      expect(generated.some((page) => page.path.startsWith(`${CONTENT}/${folder}/`))).toBe(true);
    }
    expect(existsSync(join(ROOT, 'docs-site', 'astro.config.mjs'))).toBe(true);
  });
});
