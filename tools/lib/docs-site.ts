/**
 * BieberKit
 *
 * @file        tools/lib/docs-site.ts
 * @description Makes the pages of the documentation site from docs/: a title in the front matter, and links between the pages that still lead somewhere.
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

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Bundled } from './bundle-docs.ts';

/** One folder of `docs/` and where its pages go in the site. */
interface Section {
  readonly from: string;
  readonly to: string;
  /** Files that are not pages: the index of a folder that the site shows another way, and a template. */
  readonly skip: readonly string[];
}

export const SECTIONS: readonly Section[] = [
  { from: 'guides', to: 'guides', skip: [] },
  { from: 'modules', to: 'reference', skip: ['README.md', '_template.md'] },
  { from: 'spec', to: 'reference', skip: [] },
  { from: 'adr', to: 'decisions', skip: ['README.md', '0000-template.md'] },
  { from: 'releases', to: 'releases', skip: [] },
];

const CONTENT = 'docs-site/src/content/docs';
const HEADER = /^<!--[\s\S]*?-->\n\s*/;

/** The slug of a page: the name of the file, lower case, with SPEC as `specification`. */
const slugOf = (file: string): string =>
  file === 'SPEC.md' ? 'specification' : file.replace(/\.md$/, '').toLowerCase();

/** The pages by file name, for the links of one page to another. A name that two folders share leads nowhere. */
function pagesByName(root: string): Map<string, string> {
  const pages = new Map<string, string>();
  const ambiguous = new Set<string>();
  for (const section of SECTIONS) {
    for (const file of readdirSync(join(root, 'docs', section.from)).filter(
      (name) => name.endsWith('.md') && !section.skip.includes(name),
    )) {
      if (pages.has(file)) ambiguous.add(file);
      pages.set(file, `/${section.to}/${slugOf(file)}/`);
    }
  }
  for (const name of ambiguous) pages.delete(name);
  return pages;
}

/** A link such as `(../modules/core.md#errors)` becomes the address of the page, and any other link stays. */
function linked(text: string, pages: ReadonlyMap<string, string>): string {
  return text.replace(
    /\]\((?!https?:|#|mailto:)([^)\s]*?([\w.-]+\.md))(#[^)\s]*)?\)/g,
    (whole, _path: string, file: string, fragment?: string) => {
      const page = pages.get(file);
      return page === undefined ? whole : `](${page}${fragment ?? ''})`;
    },
  );
}

const titleOf = (body: string, fallback: string): string => /^# (.+)$/m.exec(body)?.[1]?.trim() ?? fallback;

/** One page: the front matter that Starlight needs first, then the file with its first heading left to the title of the page. */
export function pageOf(text: string, fallback: string, pages: ReadonlyMap<string, string>): string {
  const header = HEADER.exec(text)?.[0] ?? '';
  const body = text.slice(header.length);
  const title = titleOf(body, fallback);
  const description = /@description\s+(.+)/.exec(header)?.[1]?.trim();
  const front = [
    '---',
    `title: ${JSON.stringify(title)}`,
    ...(description === undefined ? [] : [`description: ${JSON.stringify(description)}`]),
    '---',
    '',
  ];
  return `${front.join('\n')}${linked(body.replace(/^# .+\n+/m, ''), pages)}`;
}

/** Every generated page of the site, with its path from the root of the repository. */
export function siteContent(root: string): Bundled[] {
  const pages = pagesByName(root);
  return SECTIONS.flatMap((section) =>
    readdirSync(join(root, 'docs', section.from))
      .filter((file) => file.endsWith('.md') && !section.skip.includes(file))
      .map((file) => ({
        path: `${CONTENT}/${section.to}/${slugOf(file)}.md`,
        content: pageOf(readFileSync(join(root, 'docs', section.from, file), 'utf8'), file.replace(/\.md$/, ''), pages),
      })),
  );
}

/** The folders of `siteContent` that are made, so that a build can empty them first. */
export const GENERATED_FOLDERS: readonly string[] = [...new Set(SECTIONS.map((section) => `${CONTENT}/${section.to}`))];
