/**
 * BieberKit
 *
 * @file        packages/mail/src/adapters/react-email/layout.ts
 * @description The few components that the mails need, drawn with tables and inline styles for mail clients: layout, heading, text, button and block HTML (M-02).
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

import { createElement as h } from 'react';
import type { CSSProperties, ReactElement, ReactNode } from 'react';

const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif';

const page: CSSProperties = { margin: 0, padding: 0, backgroundColor: '#f4f5f7', fontFamily: FONT, color: '#1f2933' };
const card: CSSProperties = { backgroundColor: '#ffffff', borderRadius: 8, padding: '32px 32px 24px' };

/** The address of a link in a mail: only these schemes are links, so a prop can never make `javascript:`. */
export function safeHref(value: string): string | undefined {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export interface MailLayoutProps {
  /** The language of the mail, for `lang` and for screen readers. */
  readonly lang: string;
  /** The title of the document. */
  readonly title: string;
  /** The line that an inbox shows beside the subject. */
  readonly preview?: string;
  readonly children?: ReactNode;
}

/** The page of a mail: a centered column of at most 600 px in a table, which is what mail clients draw the same way. */
export function MailLayout(props: MailLayoutProps): ReactElement {
  return h(
    'html',
    { lang: props.lang },
    h(
      'head',
      null,
      h('meta', { charSet: 'utf-8' }),
      h('meta', { name: 'viewport', content: 'width=device-width' }),
      h('title', null, props.title),
    ),
    h(
      'body',
      { style: page },
      props.preview === undefined
        ? null
        : h('div', { style: { display: 'none', overflow: 'hidden', maxHeight: 0, opacity: 0 } }, props.preview),
      h(
        'table',
        { role: 'presentation', width: '100%', cellPadding: 0, cellSpacing: 0, style: { padding: '24px 0' } },
        h(
          'tbody',
          null,
          h(
            'tr',
            null,
            h(
              'td',
              { align: 'center' },
              h(
                'table',
                { role: 'presentation', width: '100%', cellPadding: 0, cellSpacing: 0, style: { maxWidth: 600 } },
                h('tbody', null, h('tr', null, h('td', { style: card }, props.children))),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

export function MailHeading(props: { readonly children?: ReactNode }): ReactElement {
  return h('h1', { style: { margin: '0 0 16px', fontSize: 22, lineHeight: '30px', fontWeight: 600 } }, props.children);
}

export function MailText(props: { readonly children?: ReactNode }): ReactElement {
  return h('p', { style: { margin: '0 0 16px', fontSize: 15, lineHeight: '24px' } }, props.children);
}

/** A link that looks like a button. An address that is not http, https or mailto draws the label with no link. */
export function MailButton(props: { readonly href: string; readonly children?: ReactNode }): ReactElement {
  const href = safeHref(props.href);
  const style: CSSProperties = {
    display: 'inline-block',
    padding: '12px 24px',
    borderRadius: 6,
    backgroundColor: '#2f54eb',
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 600,
    textDecoration: 'none',
  };
  return h(
    'p',
    { style: { margin: '24px 0' } },
    href === undefined ? h('span', { style: style }, props.children) : h('a', { href, style }, props.children),
  );
}

/**
 * Block content that was already written as HTML by the serializer of `@bieberkit/content` (CNT-05), which escapes every text and checks
 * every address. Pass nothing else here: this is the one place where a template writes HTML that it did not build.
 */
export function BlockHtml(props: { readonly html: string }): ReactElement {
  return h('div', { dangerouslySetInnerHTML: { __html: props.html } });
}
