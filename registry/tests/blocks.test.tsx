/**
 * BieberKit
 *
 * @file        registry/tests/blocks.test.tsx
 * @description Tests of the logic and the drawing of the blocks of the registry that need no browser: totals, moves, importable kinds, and the classes of the site components (REG-01, UI-09, SITE-08).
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

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { aggregatePath, countsOf } from '../admin/src/blocks/dashboard-counts/counts.ts';
import { TileView } from '../admin/src/blocks/dashboard-counts/DashboardCounts.tsx';
import { DecisionButtons } from '../admin/src/blocks/approval-panel/ApprovalPanel.tsx';
import { askedKeys, inputOf, missingKeys, toneOf } from '../admin/src/blocks/approval-panel/decision.ts';
import { importable } from '../admin/src/blocks/import-page/importable.ts';
import { en, vi, zh } from '../admin/src/blocks/dashboard-counts/messages.ts';
import * as approval from '../admin/src/blocks/approval-panel/messages.ts';
import * as imports from '../admin/src/blocks/import-page/messages.ts';
import { Button, buttonVariants } from '../site/src/components/ui/button.tsx';
import { Card, CardTitle } from '../site/src/components/ui/card.tsx';
import { Input } from '../site/src/components/ui/input.tsx';
import { cn } from '../site/src/lib/utils.ts';

describe('API-15 the totals of the dashboard block', () => {
  it('API-15 asks the aggregate route for a count, grouped when a field is named', () => {
    expect(aggregatePath('/api/v1/approvals/requests', 'status')).toBe(
      '/api/v1/approvals/requests/aggregate?count=true&groupBy=status',
    );
    expect(aggregatePath('/api/v1/approvals/requests', undefined)).toBe(
      '/api/v1/approvals/requests/aggregate?count=true',
    );
  });

  it('API-15 reads the total and the groups from the answer', () => {
    const body = {
      data: [
        { group: { status: 'approved' }, count: 4 },
        { group: { status: 'pending' }, count: 2 },
        { group: { status: null }, count: 1 },
      ],
    };
    expect(countsOf(body, 'status')).toEqual({
      total: 7,
      groups: [
        { value: 'approved', count: 4 },
        { value: 'pending', count: 2 },
        { value: '', count: 1 },
      ],
    });
    expect(countsOf({ data: [{ group: {}, count: 5 }] }, undefined)).toEqual({ total: 5, groups: [] });
  });

  it.each([[null], [{}], [{ data: 'x' }], [{ data: [{ count: 'many' }] }], [[]]])(
    'API-15 an answer of another shape (%j) is no counts',
    (body) => {
      expect(countsOf(body, 'status')).toBeUndefined();
    },
  );

  it('UI-09 draws a tile with its total and its groups, or says that the totals are not there', () => {
    const base = { title: 'Requests', loading: false, unavailable: 'No totals here.', valueLabel: (v: string) => v };
    const drawn = renderToStaticMarkup(
      <TileView {...base} counts={{ total: 3, groups: [{ value: 'pending', count: 3 }] }} />,
    );
    expect(drawn).toContain('Requests');
    expect(drawn).toContain('pending: 3');
    expect(renderToStaticMarkup(<TileView {...base} counts={undefined} />)).toContain('No totals here.');
  });
});

const move = (name: string, input?: Record<string, unknown>) => ({
  name,
  from: ['pending'],
  to: name,
  permission: `x.${name}`,
  allowed: true,
  path: `/x/{id}/actions/${name}`,
  ...(input === undefined ? {} : { input }),
});

describe('MOD-06 the approval panel', () => {
  it('MOD-06 the main move is the primary one and a refusal is a danger', () => {
    expect([toneOf('approve'), toneOf('reject'), toneOf('withdraw')]).toEqual(['primary', 'danger', 'default']);
  });

  it('MOD-06 asks for the required texts of the input of a move, and for nothing when it has no input', () => {
    const reject = move('reject', {
      type: 'object',
      properties: { reason: { type: 'string' }, note: { type: 'string' }, level: { type: 'integer' } },
      required: ['reason', 'level'],
    });
    expect(askedKeys(reject)).toEqual(['reason']);
    expect(askedKeys(move('approve'))).toEqual([]);
  });

  it('MOD-06 a reason of spaces is missing, and the body that is sent is trimmed', () => {
    expect(missingKeys(['reason'], { reason: '   ' })).toEqual(['reason']);
    expect(missingKeys(['reason'], { reason: 'Over budget' })).toEqual([]);
    expect(inputOf(['reason'], { reason: '  Over budget ' })).toEqual({ reason: 'Over budget' });
    expect(inputOf([], {})).toBeUndefined();
  });

  it('MOD-06 draws one button for each move, with the word for it, and disables them while one runs', () => {
    const moves = [move('approve'), move('reject')];
    const markup = renderToStaticMarkup(
      <DecisionButtons moves={moves} busy label={(name) => `Do ${name}`} onChoose={() => undefined} />,
    );
    expect(markup).toContain('Do approve');
    expect(markup).toContain('Do reject');
    expect(markup.match(/disabled/g)?.length).toBeGreaterThanOrEqual(2);
  });
});

const entity = (name: string, create: boolean, can: boolean) => ({
  name,
  operations: { list: true, get: true, create, update: true, delete: true },
  can: { read: true, create: can, update: true, delete: true },
});

describe('IO-03 the import page', () => {
  it('IO-03 offers the kinds that the person may create, sorted, without the ones that the project leaves out', () => {
    const entities = [
      entity('b.B', true, true),
      entity('a.A', true, true),
      entity('c.C', false, true),
      entity('d.D', true, false),
      entity('e.E', true, true),
    ];
    expect(importable(entities, ['e.E']).map((item) => item.name)).toEqual(['a.A', 'b.B']);
  });
});

const holes = (text: string | undefined): string[] => [...(text ?? '').matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '');

describe('UI-05 the texts of the blocks', () => {
  it.each([
    ['dashboard-counts', { en, vi, zh }],
    ['approval-panel', approval],
    ['import-page', imports],
  ] as const)('UI-05 %s has the same keys and the same placeholders in en, vi and zh', (_name, texts) => {
    const keys = Object.keys(texts.en).toSorted();
    expect(Object.keys(texts.vi).toSorted()).toEqual(keys);
    expect(Object.keys(texts.zh).toSorted()).toEqual(keys);
    for (const key of keys) {
      expect(key.startsWith('app.')).toBe(true);
      expect(holes(texts.vi[key])).toEqual(holes(texts.en[key]));
      expect(holes(texts.zh[key])).toEqual(holes(texts.en[key]));
    }
  });
});

describe('SITE-08 the components of the site', () => {
  it('SITE-08 cn joins the classes and lets the last one of a clash win', () => {
    expect(cn('px-2 py-1', false, 'px-4')).toBe('py-1 px-4');
    expect(cn(['a', { b: true, c: false }])).toBe('a b');
  });

  it('SITE-08 a button is a button with the classes of its variant and size', () => {
    const markup = renderToStaticMarkup(
      <Button variant="destructive" size="lg">
        Delete
      </Button>,
    );
    expect(markup).toContain('<button');
    expect(markup).toContain('bg-destructive');
    expect(markup).toContain('min-h-12');
    expect(buttonVariants()).toContain('bg-primary');
  });

  it('SITE-08 a class that the caller gives wins over the one of the component', () => {
    expect(renderToStaticMarkup(<Button className="min-h-20">Go</Button>)).toContain('min-h-20');
    expect(renderToStaticMarkup(<Button className="min-h-20">Go</Button>)).not.toContain('min-h-11');
  });

  it('SITE-08 an input is an input and keeps what the caller gives it', () => {
    const markup = renderToStaticMarkup(<Input name="email" placeholder="you@example.com" aria-invalid />);
    expect(markup).toContain('<input');
    expect(markup).toContain('placeholder="you@example.com"');
    expect(markup).toContain('name="email"');
  });

  it('SITE-08 a card draws its parts', () => {
    const markup = renderToStaticMarkup(
      <Card>
        <CardTitle>Plan</CardTitle>
      </Card>,
    );
    expect(markup).toContain('data-slot="card"');
    expect(markup).toContain('Plan');
  });
});
