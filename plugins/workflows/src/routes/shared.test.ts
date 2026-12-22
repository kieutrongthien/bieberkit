/**
 * BieberKit
 *
 * @file        plugins/workflows/src/routes/shared.test.ts
 * @description Tests of the view of a run that the admin gets, and of what it says about the next try (WF-06).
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

import { expect, it } from 'vitest';
import type { WorkflowRunSummary } from '@bieberkit/workflows';
import { viewOf } from './shared.ts';

const run = (over: Partial<WorkflowRunSummary>): WorkflowRunSummary => ({
  id: '01900000-0000-7000-8000-000000000001',
  workflow: 'shop.fulfil',
  status: 'running',
  input: null,
  stepIndex: 0,
  outputs: {},
  attempt: 0,
  wakeAt: null,
  waitEvent: null,
  error: null,
  version: 1,
  createdAt: 1,
  updatedAt: 1,
  finishedAt: null,
  ...over,
});

it('WF-06 the time of the lease of a step that is running is not shown as the time of the next try', () => {
  expect(viewOf(run({ status: 'running', attempt: 0, wakeAt: 5000 }))['wakeAt']).toBeNull();
  expect(viewOf(run({ status: 'compensating', attempt: 0, wakeAt: 5000 }))['wakeAt']).toBeNull();
});

it('WF-06 the time of a try that waits for its backoff, and the time of a wait, are shown', () => {
  expect(viewOf(run({ status: 'running', attempt: 1, wakeAt: 5000 }))['wakeAt']).toBe('1970-01-01T00:00:05.000Z');
  expect(viewOf(run({ status: 'waiting', attempt: 0, wakeAt: 5000 }))['wakeAt']).toBe('1970-01-01T00:00:05.000Z');
});
