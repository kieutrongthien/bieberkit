/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/services/signature.ts
 * @description The signature of a delivery, `t=<time>,v1=<hex>`, and its check in constant time, for the plugin and for the plugins of providers (WH-01, WH-03).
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

import { createHmac, timingSafeEqual } from 'node:crypto';

/** A receiver refuses a time older than this, or as far ahead (WH-01). */
export const SIGNATURE_TOLERANCE_SECONDS = 300;

const sign = (secret: string, time: number, body: string): string =>
  createHmac('sha256', secret)
    .update(`${String(time)}.${body}`)
    .digest('hex');

export interface SignInput {
  readonly secret: string;
  readonly body: string;
  /** Unix seconds. The present time by default. */
  readonly at?: number;
}

/** The value of `X-BieberKit-Signature`: `t=<unix seconds>,v1=<hex>`, the HMAC-SHA256 of `<t>.<body>` with the secret (WH-01). */
export function signBody({ secret, body, at }: SignInput): string {
  const time = at ?? Math.floor(Date.now() / 1000);
  return `t=${String(time)},v1=${sign(secret, time, body)}`;
}

export interface VerifyInput {
  readonly secret: string;
  /** The header as it came. */
  readonly header: string;
  /** The raw body, byte for byte as it was received. */
  readonly body: string;
  readonly toleranceSeconds?: number;
  /** Unix seconds. The present time by default. */
  readonly now?: number;
}

/**
 * Checks the header of a delivery, or of a provider that signs the same way (WH-03). It is false for a body or a secret that is not the
 * signed one, for a time outside the tolerance and for a header that is not `t=...,v1=...`. The compare is in constant time.
 */
export function verifySignature({ secret, header, body, toleranceSeconds, now }: VerifyInput): boolean {
  const tolerance = toleranceSeconds ?? SIGNATURE_TOLERANCE_SECONDS;
  let time: number | undefined;
  const candidates: string[] = [];
  for (const part of header.split(',')) {
    const at = part.indexOf('=');
    if (at < 0) continue;
    const key = part.slice(0, at).trim();
    const value = part.slice(at + 1).trim();
    if (key === 't' && /^\d{1,12}$/.test(value)) time = Number(value);
    else if (key === 'v1' && /^[0-9a-f]{64}$/.test(value)) candidates.push(value);
  }
  if (time === undefined || candidates.length === 0) return false;
  if (Math.abs((now ?? Math.floor(Date.now() / 1000)) - time) > tolerance) return false;
  const expected = Buffer.from(sign(secret, time, body), 'hex');
  // Every candidate is compared, so the time does not tell which one was right.
  let found = false;
  for (const candidate of candidates) {
    if (timingSafeEqual(expected, Buffer.from(candidate, 'hex'))) found = true;
  }
  return found;
}
