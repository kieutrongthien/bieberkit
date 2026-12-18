/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/services/signature.test.ts
 * @description Tests of the signature of a delivery: its shape, a changed body, time, secret or header, the tolerance and several values (WH-01, WH-03).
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
import { signBody, verifySignature } from './signature.ts';

const SECRET = 'whsec_k3y';
const BODY = '{"id":"0190f6b2","event":"crm.deal.created"}';
const NOW = 1_800_000_000;

describe('WH-01 the signature of a delivery', () => {
  it('WH-01 the header is the time and the HMAC-SHA256 of "<time>.<body>", in hex', () => {
    const header = signBody({ secret: SECRET, body: BODY, at: NOW });
    expect(header).toMatch(/^t=1800000000,v1=[0-9a-f]{64}$/);
    expect(signBody({ secret: SECRET, body: BODY, at: NOW })).toBe(header);
  });

  it('WH-03 a header that was made by signBody verifies, and a changed body, time, secret or shape does not', () => {
    const header = signBody({ secret: SECRET, body: BODY, at: NOW });
    const check = (over: { secret?: string; header?: string; body?: string; now?: number }) =>
      verifySignature({ secret: SECRET, header, body: BODY, now: NOW, ...over });
    expect(check({})).toBe(true);
    expect(check({ body: `${BODY} ` })).toBe(false);
    expect(check({ secret: 'whsec_other' })).toBe(false);
    expect(check({ header: header.replace('t=1800000000', 't=1800000001') })).toBe(false);
    expect(check({ header: header.slice(0, -1) })).toBe(false);
    for (const bad of ['', 'garbage', 't=1800000000', 'v1=abcd', 't=abc,v1=00', `t=${String(NOW)},v1=zz`])
      expect({ bad, ok: check({ header: bad }) }).toEqual({ bad, ok: false });
  });

  it('WH-03 a time older than the tolerance fails, a time too far ahead fails, and the default tolerance is 5 minutes', () => {
    const header = signBody({ secret: SECRET, body: BODY, at: NOW });
    expect(verifySignature({ secret: SECRET, header, body: BODY, now: NOW + 300 })).toBe(true);
    expect(verifySignature({ secret: SECRET, header, body: BODY, now: NOW + 301 })).toBe(false);
    expect(verifySignature({ secret: SECRET, header, body: BODY, now: NOW - 301 })).toBe(false);
    expect(verifySignature({ secret: SECRET, header, body: BODY, now: NOW + 3000, toleranceSeconds: 3600 })).toBe(true);
  });

  it('WH-03 the header may carry several v1 values, as in a change of secret, and one right value is enough', () => {
    const good = signBody({ secret: SECRET, body: BODY, at: NOW });
    const header = `t=${String(NOW)},v1=${'0'.repeat(64)},${good.split(',')[1] ?? ''}`;
    expect(verifySignature({ secret: SECRET, header, body: BODY, now: NOW })).toBe(true);
  });
});
