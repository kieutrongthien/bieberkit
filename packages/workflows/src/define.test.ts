/**
 * BieberKit
 *
 * @file        packages/workflows/src/define.test.ts
 * @description Tests of the declaration of a workflow and of its wait steps: names, unique steps, attempts and the event of a transition (WF-01, WF-05).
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

import * as z from 'zod/mini';
import { expect, it } from 'vitest';
import { entityEventName } from '@bieberkit/data/orm';
import { defineWorkflow, waitForEvent, waitForTimer, waitForTransition } from './index.ts';

const input = z.object({ orderId: z.string() });
const run = (): string => 'ok';

const refused = expect.objectContaining({ code: 'WORKFLOW_DEFINITION_INVALID', status: 500 });

it('WF-01 a workflow keeps its name, its input and its steps in order', () => {
  const flow = defineWorkflow({
    name: 'shop.fulfil',
    input,
    steps: [
      { name: 'reserve', run },
      { name: 'ship', run },
    ],
  });
  expect(flow.name).toBe('shop.fulfil');
  expect(flow.steps.map((step) => step.name)).toEqual(['reserve', 'ship']);
});

it('WF-01 a name is <module>.<workflow> in lower case', () => {
  for (const name of ['fulfil', 'Shop.Fulfil', 'shop.', 'shop fulfil', ''])
    expect(() => defineWorkflow({ name, input, steps: [{ name: 'a', run }] })).toThrow(refused);
});

it('WF-01 a workflow has one step or more, and a step name is unique in it', () => {
  expect(() => defineWorkflow({ name: 'shop.empty', input, steps: [] })).toThrow(refused);
  expect(() =>
    defineWorkflow({
      name: 'shop.twice',
      input,
      steps: [
        { name: 'a', run },
        { name: 'a', run },
      ],
    }),
  ).toThrow(refused);
  expect(() => defineWorkflow({ name: 'shop.nameless', input, steps: [{ name: '', run }] })).toThrow(refused);
});

it('WF-03 the attempts of a step are a whole number from 1 to 20, and the default is 3', () => {
  expect(() => defineWorkflow({ name: 'shop.none', input, steps: [{ name: 'a', run, attempts: 0 }] })).toThrow(refused);
  expect(() => defineWorkflow({ name: 'shop.many', input, steps: [{ name: 'a', run, attempts: 21 }] })).toThrow(
    refused,
  );
  expect(() => defineWorkflow({ name: 'shop.half', input, steps: [{ name: 'a', run, attempts: 1.5 }] })).toThrow(
    refused,
  );
  const flow = defineWorkflow({ name: 'shop.plain', input, steps: [{ name: 'a', run }] });
  expect(flow.steps[0]?.attempts).toBe(3);
  expect(flow.steps[0]?.backoffMs(1)).toBe(1000);
  expect(flow.steps[0]?.backoffMs(3)).toBe(4000);
});

it('WF-03 a try of a step may take 1 ms to 1 hour, and the default is 5 minutes', () => {
  for (const timeoutMs of [0, -1, 1.5, Number.NaN, 3_600_001])
    expect(() => defineWorkflow({ name: 'shop.slow', input, steps: [{ name: 'a', run, timeoutMs }] })).toThrow(refused);
  expect(defineWorkflow({ name: 'shop.plain', input, steps: [{ name: 'a', run }] }).steps[0]?.timeoutMs).toBe(300_000);
  expect(
    defineWorkflow({ name: 'shop.quick', input, steps: [{ name: 'a', run, timeoutMs: 2000 }] }).steps[0]?.timeoutMs,
  ).toBe(2000);
});

it('WF-04 a timer waits a positive number of milliseconds, and an event wait names an event', () => {
  expect(waitForTimer({ name: 'cool-off', ms: 1000 }).name).toBe('cool-off');
  expect(() => waitForTimer({ name: 'cool-off', ms: 0 })).toThrow(refused);
  expect(() => waitForEvent({ name: 'paid', event: '' })).toThrow(refused);
  expect(() => waitForEvent({ name: 'paid', event: 'shop.paid', timeoutMs: -1 })).toThrow(refused);
});

it('WF-05 a wait for a transition waits for the event that the entity emits for it', () => {
  const step = waitForTransition({
    name: 'approval',
    entity: 'shop.Order',
    transition: 'approve',
    recordId: (ctx: { input: { orderId: string } }) => ctx.input.orderId,
  });
  expect(step.wait).toMatchObject({ kind: 'event', event: entityEventName('shop.Order', 'approve') });
});
