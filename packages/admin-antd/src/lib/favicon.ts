/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/favicon.ts
 * @description The icon of the tab that an administrator sets, and its return to the icon that the page came with (UI-33).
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

/** The parts of a page that the icon of the tab needs, so that a test can give a page of its own. */
export interface FaviconLink {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  remove(): void;
  readonly dataset: Record<string, string | undefined>;
}

export interface FaviconPage {
  querySelectorAll(selector: string): Iterable<FaviconLink>;
  createElement(tag: 'link'): FaviconLink;
  append(link: FaviconLink): void;
}

const real = (): FaviconPage => ({
  querySelectorAll: (selector) => document.querySelectorAll<HTMLLinkElement>(selector),
  createElement: () => {
    const link = document.createElement('link');
    link.rel = 'icon';
    return link;
  },
  append: (link) => {
    if (link instanceof Node) document.head.append(link);
  },
});

/**
 * Puts the icon of the tab that an administrator set. A page that has an icon gets it replaced, and its own comes back when the
 * setting is taken away; a page that has none gets a link of its own, which is taken away again.
 */
export function setFavicon(href: string | undefined, page: FaviconPage = real()): void {
  const links = [...page.querySelectorAll('link[rel~="icon"]')];
  if (href === undefined) {
    for (const link of links) {
      if (link.dataset['bkMade'] !== undefined) {
        link.remove();
        continue;
      }
      const original = link.dataset['bkHref'];
      if (original !== undefined) link.setAttribute('href', original);
      const type = link.dataset['bkType'];
      if (type !== undefined && type !== '') link.setAttribute('type', type);
    }
    return;
  }
  for (const link of links) {
    if (link.dataset['bkMade'] !== undefined) {
      link.setAttribute('href', href);
      continue;
    }
    link.dataset['bkHref'] ??= link.getAttribute('href') ?? '';
    link.dataset['bkType'] ??= link.getAttribute('type') ?? '';
    link.setAttribute('href', href);
    // The picture has a kind that the page does not know, so the one that the page named is left out.
    link.removeAttribute('type');
  }
  if (links.length === 0) {
    const made = page.createElement('link');
    made.dataset['bkMade'] = '1';
    made.setAttribute('href', href);
    page.append(made);
  }
}
