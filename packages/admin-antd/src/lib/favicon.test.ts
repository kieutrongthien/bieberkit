/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/favicon.test.ts
 * @description Tests of the icon of the tab that an administrator sets, and of its return to the icon of the page (UI-33).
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

import { describe, expect, it } from 'vitest';
import { setFavicon } from './favicon.ts';
import type { FaviconPage } from './favicon.ts';

class Link {
  readonly attributes = new Map<string, string>();
  readonly dataset: Record<string, string | undefined> = {};
  removed = false;
  readonly page: Page;
  constructor(page: Page) {
    this.page = page;
  }
  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }
  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }
  remove(): void {
    this.removed = true;
    this.page.links = this.page.links.filter((link) => link !== this);
  }
}

class Page implements FaviconPage {
  links: Link[] = [];
  querySelectorAll(): Link[] {
    return [...this.links];
  }
  createElement(): Link {
    return new Link(this);
  }
  append(link: Link): void {
    this.links.push(link);
  }
}

const hrefs = (page: Page): (string | null)[] => page.links.map((link) => link.getAttribute('href'));

describe('UI-33 the icon of the tab', () => {
  it('replaces the icon that the page has, and gives it back when the setting is taken away', () => {
    const page = new Page();
    const own = new Link(page);
    own.setAttribute('href', '/favicon.svg');
    own.setAttribute('type', 'image/svg+xml');
    page.links.push(own);
    setFavicon('data:image/png;base64,AAAA', page);
    expect(hrefs(page)).toEqual(['data:image/png;base64,AAAA']);
    expect(own.getAttribute('type')).toBeNull();
    setFavicon(undefined, page);
    expect(hrefs(page)).toEqual(['/favicon.svg']);
    expect(own.getAttribute('type')).toBe('image/svg+xml');
  });

  it('makes an icon for a page that has none, and takes it away again, whatever the number of changes', () => {
    const page = new Page();
    setFavicon('data:image/png;base64,AAAA', page);
    setFavicon('data:image/png;base64,BBBB', page);
    expect(hrefs(page)).toEqual(['data:image/png;base64,BBBB']);
    setFavicon(undefined, page);
    expect(page.links).toEqual([]);
    setFavicon(undefined, page);
    expect(page.links).toEqual([]);
  });
});
