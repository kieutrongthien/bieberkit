/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/parts.test.ts
 * @description Tests of the shared parts of a page, as the markup that they draw (UI-39, UI-40).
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

import { createElement } from 'react';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DataList } from './DataList.tsx';
import { EmptyState } from './EmptyState.tsx';
import { FormSection } from './FormSection.tsx';
import { PageHeader } from './PageHeader.tsx';
import { PersonCell } from './PersonCell.tsx';
import { StatusBadge } from './StatusBadge.tsx';
import { Technical } from './Technical.tsx';
import { When } from './When.tsx';

const draw = (element: ReactElement): string => renderToStaticMarkup(element);
const count = (markup: string, part: string): number => markup.split(part).length - 1;

interface Row {
  readonly id: string;
  readonly name: string;
}

const list = (extra: Record<string, unknown>): string =>
  draw(
    createElement(DataList<Row>, {
      label: 'People',
      rows: [],
      rowKey: (row: Row) => row.id,
      columns: [{ key: 'name', title: 'Name', render: (row: Row) => row.name }],
      empty: 'Nobody matches.',
      ...extra,
    }),
  );

describe('UI-40 the frame of a page', () => {
  it('UI-40 a page header has one heading of the first level, with the badge, the sentence and the actions', () => {
    const markup = draw(
      createElement(PageHeader, {
        title: 'Olivia Bennett',
        description: 'olivia@example.com',
        badge: 'Active',
        actions: createElement('button', { type: 'button' }, 'Disable'),
      }),
    );
    expect(count(markup, '<h1')).toBe(1);
    for (const text of ['Olivia Bennett', 'olivia@example.com', 'Active', 'Disable']) expect(markup).toContain(text);
  });

  it('UI-40 an empty state says what is empty, why, and offers the next step', () => {
    const markup = draw(
      createElement(EmptyState, {
        title: 'No files yet',
        text: 'Upload the first one.',
        action: createElement('button', { type: 'button' }, 'Upload'),
      }),
    );
    for (const text of ['No files yet', 'Upload the first one.', 'Upload']) expect(markup).toContain(text);
  });

  it('UI-40 a section of a form is a region named by its title', () => {
    const markup = draw(
      createElement(FormSection, { title: 'Profile', description: 'Who they are.', children: 'fields' }),
    );
    const id = /<h2[^>]* id="([^"]+)"/.exec(markup)?.[1];
    expect(id).toBeDefined();
    expect(markup).toContain(`aria-labelledby="${id ?? ''}"`);
    expect(markup).toContain('Who they are.');
  });
});

describe('UI-40 the parts of a row', () => {
  it('UI-07 a state has its text, and its color is a dot that a screen reader does not read', () => {
    const markup = draw(createElement(StatusBadge, { tone: 'success', children: 'Active' }));
    expect(markup).toContain('bk-status-success');
    expect(markup).toMatch(/<span[^>]*aria-hidden="true"/);
    expect(markup).toContain('Active');
  });

  it('UI-40 a person has initials of the first and the last word of the name, which a screen reader does not read', () => {
    const markup = draw(createElement(PersonCell, { name: 'Lê Thu Hà', secondary: 'ha@example.com' }));
    expect(markup).toMatch(/aria-hidden="true"[^>]*>LH</);
    expect(markup).toContain('ha@example.com');
  });

  it('UI-39 the technical details are closed until a person opens them', () => {
    const markup = draw(createElement(Technical, { items: [{ label: 'Identifier', value: '01a2-bc' }] }));
    expect(markup).toContain('<details');
    expect(markup).not.toMatch(/<details[^>]* open/);
    expect(markup).toContain('01a2-bc');
  });

  it('UI-40 how long ago is a time element that keeps the exact instant', () => {
    const markup = draw(createElement(When, { at: '2026-01-02T03:04:05.000Z' }));
    expect(markup).toContain('dateTime="2026-01-02T03:04:05.000Z"');
    expect(markup).toContain('2026');
  });
});

describe('UI-40 the states of a list', () => {
  it('UI-40 with no rows it shows the empty state', () => {
    expect(list({})).toContain('Nobody matches.');
    expect(list({})).toContain('bk-empty');
  });

  it('UI-40 a call that failed is shown with a retry, and not as an empty list', () => {
    const markup = list({ error: new Error('boom'), onRetry: () => undefined });
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('Try again');
    expect(markup).not.toContain('Nobody matches.');
  });

  it('UI-40 a call that failed keeps the rows that were read before', () => {
    const markup = list({ error: new Error('boom'), rows: [{ id: '1', name: 'Anna' }] });
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('Anna');
  });

  it('UI-40 a row with actions has a button of its own that is named after the row', () => {
    const markup = list({
      rows: [{ id: '1', name: 'Anna' }],
      rowLabel: (row: Row) => row.name,
      rowActions: () => [{ key: 'open', label: 'Open', onSelect: () => undefined }],
    });
    expect(markup).toContain('aria-label="Actions for Anna"');
  });
});
