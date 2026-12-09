/**
 * BieberKit
 *
 * @file        plugins/theme/site/index.tsx
 * @description Provides the CMS site layout and themed content blocks.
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

import type { BlockComponents } from '@bieberkit/content/react';
import type { ReactNode } from 'react';

export interface SiteLayoutProps {
  readonly title: string;
  readonly items: readonly { readonly label: string; readonly href: string }[];
  readonly locale?: string | undefined;
  readonly children?: ReactNode;
}

const messages = {
  en: { skip: 'Skip to content', home: 'Home', navigation: 'Main navigation' },
  vi: { skip: 'Đến nội dung chính', home: 'Trang chủ', navigation: 'Điều hướng chính' },
  zh: { skip: '跳至主要内容', home: '首页', navigation: '主导航' },
};

export function SiteLayout({ title, items, locale, children }: SiteLayoutProps): ReactNode {
  const language = locale?.split('-')[0]?.toLowerCase();
  const words = messages[language === 'vi' || language === 'zh' ? language : 'en'];
  const home = locale === undefined ? '/' : '/' + encodeURIComponent(locale) + '/';
  return (
    <div className="bk-theme">
      <a className="bk-theme-skip" href="#top">
        {words.skip}
      </a>
      <header className="bk-theme-header">
        <a className="bk-theme-brand" href={home}>
          {title}
        </a>
        {items.length > 0 && (
          <nav aria-label={words.navigation}>
            {items.map(({ label, href }, index) => (
              <a key={index} href={href}>
                {label}
              </a>
            ))}
          </nav>
        )}
      </header>
      <main id="top" tabIndex={-1}>
        {children}
      </main>
      <footer className="bk-theme-footer">
        <a href={home}>{words.home}</a>
      </footer>
    </div>
  );
}

export const blockComponents: BlockComponents = {
  cta: ({ children }) => <div className="bk-theme-callout">{children}</div>,
  quote: ({ children }) => <div className="bk-theme-quote">{children}</div>,
  table: ({ children }) => (
    <div className="bk-theme-table" tabIndex={0}>
      {children}
    </div>
  ),
};
