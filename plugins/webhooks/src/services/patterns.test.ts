/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/services/patterns.test.ts
 * @description Tests of the event patterns of an endpoint: `*`, a full name, `x.*`, and what does not match (WH-01).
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

import { describe, expect, it } from 'vitest';
import { isEventPattern, matchesEvent } from './patterns.ts';

describe('WH-01 the event patterns of an endpoint', () => {
  it('WH-01 "*" is every event, a full name is that event, and "x.*" is the events that start with "x."', () => {
    expect(matchesEvent(['*'], 'crm.deal.created')).toBe(true);
    expect(matchesEvent(['crm.deal.created'], 'crm.deal.created')).toBe(true);
    expect(matchesEvent(['crm.deal.*'], 'crm.deal.created')).toBe(true);
    expect(matchesEvent(['crm.deal.*'], 'crm.deal.stage.changed')).toBe(true);
    expect(matchesEvent(['crm.*'], 'crm.deal.created')).toBe(true);
  });

  it('WH-01 nothing else matches: not a longer name, a name that shares a start, the bare prefix or a pattern in the middle', () => {
    expect(matchesEvent(['crm.deal.created'], 'crm.deal.created.again')).toBe(false);
    expect(matchesEvent(['crm.deal.*'], 'crm.dealer.created')).toBe(false);
    expect(matchesEvent(['crm.deal.*'], 'crm.deal')).toBe(false);
    expect(matchesEvent(['crm.deal.*'], 'crm.deal.')).toBe(false);
    expect(matchesEvent(['crm.*.created'], 'crm.deal.created')).toBe(false);
    expect(matchesEvent([], 'crm.deal.created')).toBe(false);
  });

  it('WH-01 an endpoint with several patterns takes an event that matches one of them', () => {
    expect(matchesEvent(['hr.*', 'crm.deal.created'], 'crm.deal.created')).toBe(true);
    expect(matchesEvent(['hr.*', 'crm.deal.created'], 'crm.deal.deleted')).toBe(false);
  });

  it('WH-01 a pattern is a name of letters, digits, "-", "_" and ".", with "*" alone or at the end after a dot', () => {
    for (const ok of ['*', 'crm.deal.created', 'crm.deal.*', 'a', 'crm.*', 'order-line.shipped_late'])
      expect({ ok, valid: isEventPattern(ok) }).toEqual({ ok, valid: true });
    for (const bad of ['', ' ', 'crm.*.x', 'crm*', '**', '.', 'crm.', '.crm', 'crm..deal', 'crm deal', 'crm.deal.*.*'])
      expect({ bad, valid: isEventPattern(bad) }).toEqual({ bad, valid: false });
  });
});
