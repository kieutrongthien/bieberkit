/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/screens/controls.test.ts
 * @description The control of a file field of the shell: without a plugin that gives one, the value that is held is shown and cannot be changed, with the reason (UI-34, UI-35).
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

import { composeAdmin, createAdminClient, defineAdminPlugin } from '@bieberkit/admin-core';
import type { MetaField } from '@bieberkit/admin-core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientContext } from '../lib/context.ts';
import { Control, fromControl, lineProblemsOf, problemFields, toControl } from './controls.tsx';
import { RegistryContext } from '../slots/slots.tsx';
import type { AdminComponent, Registry } from '../slots/slots.tsx';

const field: MetaField = {
  key: 'attachment',
  kind: 'file',
  widget: 'file',
  required: false,
  readOnly: false,
  filterable: false,
  sortable: false,
};

const draw = (registry: Registry, currentField: MetaField = field, value: unknown = 'm-17'): string =>
  renderToStaticMarkup(
    createElement(
      ClientContext.Provider,
      { value: createAdminClient() },
      createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        createElement(
          RegistryContext.Provider,
          { value: registry },
          createElement(Control, { field: currentField, value }),
        ),
      ),
    ),
  );

const SENTENCE = 'No plugin gives a control for files';
const load = async (): Promise<{ default: AdminComponent }> => ({ default: () => null });

it('CNT-04 the content field loads the editor behind Suspense', () => {
  expect(draw(composeAdmin<AdminComponent>([]).admin, { ...field, kind: 'custom', widget: 'content' })).toContain(
    'Loading…',
  );
});

describe('UI-34 a file field of a project without a plugin for files', () => {
  it('UI-34 shows the id that it holds, which cannot be changed, and says why', () => {
    const markup = draw(composeAdmin<AdminComponent>([]).admin);
    expect(markup).toMatch(/<input[^>]*readOnly=""[^>]*value="m-17"/i);
    expect(markup).toContain(SENTENCE);
    expect(markup).not.toContain('type="file"');
  });

  it('UI-35 is drawn by the control of the plugin that gives one for its widget, and the sentence is gone', () => {
    const part = defineAdminPlugin({
      name: 'bieberkit-plugin-files',
      fields: [{ id: 'file', widget: 'file', load }],
    });
    expect(draw(composeAdmin([part]).admin)).not.toContain(SENTENCE);
  });
});

describe('CF-03 UI-03 where a problem of the API is shown', () => {
  it('CF-03 a problem inside the value of a field is shown on that field, with the part in front of the message', () => {
    const shown = problemFields(
      [
        { path: 'body.customFields.region', message: 'Is required.' },
        { path: 'body.customFields.size', message: 'Must be a number.' },
        { path: 'body.title', message: 'must not be empty' },
        { path: 'body.elsewhere.deep', message: 'x' },
      ],
      ['title', 'customFields'],
    );
    expect(shown).toEqual([
      { name: 'customFields', errors: ['region: Is required.', 'size: Must be a number.'] },
      { name: 'title', errors: ['must not be empty'] },
      { name: 'elsewhere.deep', errors: ['x'] },
    ]);
  });
});

describe('UI-11 the problems of the lines of a record', () => {
  it('UI-11 a problem of a line names the collection, the line and the field, and one of the collection has no field', () => {
    const problems = [
      { path: 'body.notes.3.text', message: 'too long' },
      { path: 'body.notes.0', message: 'not yours' },
      { path: 'body.notes', message: 'too many' },
      { path: 'body.title', message: 'of the record' },
    ];
    expect(lineProblemsOf(problems, ['notes'])).toEqual([
      { collection: 'notes', index: 3, field: 'text', message: 'too long' },
      { collection: 'notes', index: 0, field: undefined, message: 'not yours' },
      { collection: 'notes', index: -1, field: undefined, message: 'too many' },
    ]);
  });
});

describe('UI-11 a date and time in the zone of the person', () => {
  const meeting: MetaField = { ...field, key: 'meeting', kind: 'dateTime', widget: 'datetime' };
  beforeEach(() => void vi.stubEnv('TZ', 'Asia/Ho_Chi_Minh'));
  afterEach(() => void vi.unstubAllEnvs());

  it('UI-11 the control shows the time of the person, and gives the same instant back', () => {
    expect(toControl(meeting, '2026-06-01T10:00:00.000Z')).toBe('2026-06-01T17:00');
    expect(toControl(meeting, '2026-06-01T20:30:00.000Z')).toBe('2026-06-02T03:30');
    expect(fromControl(meeting, '2026-06-01T17:00')).toBe('2026-06-01T10:00:00.000Z');
  });

  it('UI-11 an instant that was not touched keeps its seconds', () => {
    const before = '2026-06-01T10:00:42.123Z';
    expect(fromControl(meeting, toControl(meeting, before), before)).toBe(before);
    expect(fromControl(meeting, '2026-06-01T18:00', before)).toBe('2026-06-01T11:00:00.000Z');
    expect(fromControl(meeting, '', before)).toBe('');
  });

  it('UI-11 an instant in the hour that the end of summer time repeats does not move', () => {
    vi.stubEnv('TZ', 'Europe/Berlin');
    // 02:30 is there twice on this night: at 00:30Z and at 01:30Z.
    for (const before of ['2026-10-25T00:30:00.000Z', '2026-10-25T01:30:00.000Z']) {
      expect(toControl(meeting, before)).toBe('2026-10-25T02:30');
      expect(fromControl(meeting, '2026-10-25T02:30', before)).toBe(before);
    }
  });

  it('UI-11 no value, and a value that is not an instant, stay as they are', () => {
    expect(toControl(meeting, null)).toBe(null);
    expect(toControl(meeting, undefined)).toBe(undefined);
    expect(toControl(meeting, 'soon')).toBe('soon');
  });
});

describe('UI-11 an amount of money', () => {
  const price: MetaField = { ...field, key: 'price', kind: 'money', widget: 'money', currency: 'VND' };

  it('UI-11 the control holds the amount as text, and gives the amount with its currency', () => {
    expect(toControl(price, { amount: '1500000', currency: 'VND' })).toBe('1500000');
    expect(toControl(price, null)).toBe(null);
    expect(fromControl(price, '2000000')).toEqual({ amount: '2000000', currency: 'VND' });
  });

  it('UI-11 no number carries the digits of an amount', () => {
    const eur: MetaField = { ...price, currency: 'EUR' };
    const amount = '9007199254740993.10';
    expect(fromControl(eur, toControl(eur, { amount, currency: 'EUR' }))).toEqual({ amount, currency: 'EUR' });
  });

  it('UI-11 an empty control is no value, and one that was not touched gives the value that it started from', () => {
    const before = { amount: '12.50', currency: 'EUR' };
    expect(fromControl(price, '')).toBe(null);
    expect(fromControl(price, null, before)).toBe(null);
    expect(fromControl(price, '12.50', before)).toBe(before);
  });

  it('UI-11 is drawn with its amount and the currency beside it', () => {
    const markup = draw(composeAdmin<AdminComponent>([]).admin, price, '1500000');
    expect(markup).toContain('value="1500000"');
    expect(markup).toContain('VND');
  });
});
