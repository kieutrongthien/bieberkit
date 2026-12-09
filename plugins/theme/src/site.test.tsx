/**
 * BieberKit
 *
 * @file        plugins/theme/src/site.test.tsx
 * @description Exercises the public CMS theme with React server rendering.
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

import { createContent } from '@bieberkit/content';
import { renderContent } from '@bieberkit/content/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { blockComponents, SiteLayout } from '../site/index.tsx';

describe('SITE-14 default public theme', () => {
  it('renders the menu in the supplied order and gives page content a main landmark', () => {
    const markup = renderToStaticMarkup(
      <SiteLayout
        title="The Journal"
        items={[
          { label: 'Home', href: '/en/' },
          { label: 'Stories', href: '/en/stories' },
        ]}
      >
        <h1>Welcome</h1>
      </SiteLayout>,
    );

    expect(markup).toContain('The Journal');
    expect(markup).toMatch(
      /<nav[^>]*>[\s\S]*<a href="\/en\/">Home<\/a>[\s\S]*<a href="\/en\/stories">Stories<\/a>[\s\S]*<\/nav>/,
    );
    expect(markup).toMatch(/<main[^>]*id="top"[^>]*><h1>Welcome<\/h1><\/main>/);
  });

  it('omits the navigation landmark when there are no menu items', () => {
    const markup = renderToStaticMarkup(<SiteLayout title="The Journal" items={[]} />);

    expect(markup).not.toContain('<nav');
  });

  it.each([
    ['en', 'Skip to content', 'Home'],
    ['vi', 'Đến nội dung chính', 'Trang chủ'],
    ['zh', '跳至主要内容', '首页'],
  ])('CMS-UX-08 renders localized keyboard and home navigation for %s', (locale, skip, home) => {
    const markup = renderToStaticMarkup(
      <SiteLayout title="The Journal" items={[]} {...{ locale }}>
        <h1>Welcome</h1>
      </SiteLayout>,
    );

    expect(markup).toMatch(new RegExp(`^<div[^>]*><a[^>]*href="#top"[^>]*>${skip}</a><header`));
    expect(markup).toMatch(new RegExp(`<header[^>]*>.*<a[^>]*href="/${locale}/"[^>]*>.*The Journal.*</a>.*</header>`));
    expect(markup).toMatch(/<main[^>]*id="top"[^>]*tabindex="-1"[^>]*><h1>Welcome<\/h1><\/main>/);
    expect(markup).toMatch(new RegExp(`<footer[^>]*>.*<a[^>]*href="/${locale}/"[^>]*>${home}</a>.*</footer>`));
  });

  it('styles a call to action around the original content renderer output', () => {
    const content = createContent();
    const document = {
      version: 1,
      blocks: [{ type: 'cta', label: 'Read more', href: '/en/stories', text: 'From the archive' }],
    };
    const markup = renderToStaticMarkup(renderContent(content, document, { components: blockComponents }));

    expect(markup).toBe(
      '<div class="bk-theme-callout"><div class="bk-cta"><p>From the archive</p><a href="/en/stories">Read more</a></div></div>',
    );
  });

  it('preserves quote semantics, inline emphasis and attribution in the themed markup', () => {
    const content = createContent();
    const document = {
      version: 1,
      blocks: [{ type: 'quote', content: [{ text: 'Publish when ready', marks: ['bold'] }], cite: 'Editorial team' }],
    };
    const markup = renderToStaticMarkup(renderContent(content, document, { components: blockComponents }));

    expect(markup).toBe(
      '<div class="bk-theme-quote"><figure class="bk-quote"><blockquote><p><strong>Publish when ready</strong></p></blockquote><figcaption>Editorial team</figcaption></figure></div>',
    );
  });
});
