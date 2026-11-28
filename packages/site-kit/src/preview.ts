/**
 * BieberKit
 *
 * @file        packages/site-kit/src/preview.ts
 * @description The signed token that opens a draft for a short while, from the admin to the site (SITE-05).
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

/** What the token opens. */
export interface PreviewSubject {
  readonly entity: string;
  readonly id: string;
  readonly locale?: string;
}

/** The longest that a token lives: a quarter of an hour. */
const LONGEST_SECONDS = 900;
const SHORTEST_SECRET = 32;

const encoder = new TextEncoder();

const encode = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

function decode(text: string): Uint8Array<ArrayBuffer> | undefined {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return undefined;
  try {
    const raw = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
    return Uint8Array.from(raw, (letter) => letter.charCodeAt(0));
  } catch {
    return undefined;
  }
}

const keyOf = (secret: string): Promise<CryptoKey> =>
  // The purpose is part of the key, so that nothing else that the secret signs is a preview token.
  crypto.subtle.importKey('raw', encoder.encode(`bk-preview:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);

export async function previewToken(input: {
  /** `SITE_REVALIDATE_SECRET`, or another secret that the API and the site share. */
  readonly secret: string;
  readonly subject: PreviewSubject;
  readonly ttlSeconds?: number;
  readonly now?: () => number;
}): Promise<string> {
  if (input.secret.length < SHORTEST_SECRET)
    throw new RangeError(`The secret of a preview token has ${String(SHORTEST_SECRET)} characters or more.`);
  const ttl = input.ttlSeconds ?? LONGEST_SECONDS;
  if (ttl <= 0 || ttl > LONGEST_SECONDS)
    throw new RangeError(`A preview token lives ${String(LONGEST_SECONDS)} seconds at most.`);
  const exp = Math.floor((input.now ?? Date.now)() / 1000) + ttl;
  const payload = encode(encoder.encode(JSON.stringify({ ...input.subject, exp })));
  const signature = await crypto.subtle.sign('HMAC', await keyOf(input.secret), encoder.encode(payload));
  return `${payload}.${encode(new Uint8Array(signature))}`;
}

/** What the token opens, or `undefined` for one that is not ours or has expired. */
export async function readPreviewToken(input: {
  readonly secret: string;
  readonly token: string;
  readonly now?: () => number;
}): Promise<PreviewSubject | undefined> {
  const [payload = '', signature = '', ...rest] = input.token.split('.');
  const signed = decode(signature);
  const body = decode(payload);
  if (rest.length > 0 || signed === undefined || body === undefined) return undefined;
  // `verify` compares in constant time.
  const ours = await crypto.subtle.verify('HMAC', await keyOf(input.secret), signed, encoder.encode(payload));
  if (!ours) return undefined;
  // The signature is ours, so the body is what `previewToken` wrote.
  const found: unknown = JSON.parse(new TextDecoder().decode(body));
  const read = (name: string): unknown => Reflect.get(Object(found), name);
  const [entity, id, locale, exp] = ['entity', 'id', 'locale', 'exp'].map(read);
  if (typeof entity !== 'string' || typeof id !== 'string' || typeof exp !== 'number') return undefined;
  if (exp < Math.floor((input.now ?? Date.now)() / 1000)) return undefined;
  return { entity, id, ...(typeof locale === 'string' ? { locale } : {}) };
}
