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
  readonly children?: ReactNode;
}

export function SiteLayout({ title, items, children }: SiteLayoutProps): ReactNode {
  return (
    <div className="bk-theme">
      <header className="bk-theme-header">
        <div className="bk-theme-brand">{title}</div>
        {items.length > 0 && (
          <nav aria-label="Main navigation">
            {items.map(({ label, href }, index) => (
              <a key={index} href={href}>
                {label}
              </a>
            ))}
          </nav>
        )}
      </header>
      <main id="top">{children}</main>
    </div>
  );
}

export const blockComponents: BlockComponents = {
  cta: ({ children }) => <div className="bk-theme-callout">{children}</div>,
  quote: ({ children }) => <div className="bk-theme-quote">{children}</div>,
};
