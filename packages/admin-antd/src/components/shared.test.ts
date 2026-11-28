/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/shared.test.ts
 * @description Tests of what the screens of plugins share: a refusal with its text and its fix, and rows as a table (UI-25, UI-36).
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

import { AdminApiError } from '@bieberkit/admin-core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DataList } from './DataList.tsx';
import { Refusal, refusalOf } from './Refusal.tsx';

const refused = new AdminApiError(
  409,
  'USERS_MANAGED_EXTERNALLY',
  'This user is managed by sso:okta.',
  'Change it there.',
);

describe('UI-25 a refusal of the server', () => {
  it('UI-25 has its text and its fix, and a failure that is no answer says that the server did not answer', () => {
    expect(refusalOf(refused, 'No answer.')).toEqual({
      text: 'This user is managed by sso:okta.',
      fix: 'Change it there.',
    });
    expect(refusalOf(new AdminApiError(500, 'X', 'Broken.', ''), 'No answer.')).toEqual({ text: 'Broken.' });
    expect(refusalOf(new TypeError('fetch failed'), 'No answer.')).toEqual({ text: 'No answer.' });
  });

  it('UI-25 is drawn as an alert with both', () => {
    const markup = renderToStaticMarkup(createElement(Refusal, { error: refused }));
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('This user is managed by sso:okta.');
    expect(markup).toContain('Change it there.');
  });
});

describe('UI-36 rows of a screen of a plugin', () => {
  const rows = [{ id: '1', name: 'Ada' }];
  const draw = (list: readonly { id: string; name: string }[]): string =>
    renderToStaticMarkup(
      createElement(DataList<{ id: string; name: string }>, {
        label: 'People',
        rows: list,
        rowKey: (row) => row.id,
        columns: [{ key: 'name', title: 'Name', render: (row) => row.name }],
        actions: (row) => createElement('button', { type: 'button' }, `Open ${row.name}`),
        empty: 'Nobody yet',
      }),
    );

  it('UI-36 are a table named by its label, with the actions of each row', () => {
    const markup = draw(rows);
    expect(markup).toContain('aria-label="People"');
    expect(markup).toContain('Name');
    expect(markup).toContain('Open Ada');
  });

  it('UI-36 say that there is nothing, in the words of the screen', () => {
    expect(draw([])).toContain('Nobody yet');
  });
});
