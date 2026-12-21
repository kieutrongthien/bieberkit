/**
 * BieberKit
 *
 * @file        packages/server/src/testing/client.ts
 * @description What a test does as a browser of a booted project: it signs a person in and reads a stream of events.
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

/** Reads a field of a JSON answer without trusting its shape. */
export const pick = (value: unknown, ...path: string[]): unknown =>
  path.reduce<unknown>(
    (at, key) => (typeof at === 'object' && at !== null ? Object.getOwnPropertyDescriptor(at, key)?.value : undefined),
    value,
  );

export interface SignedIn {
  readonly base: string;
  readonly cookie: string;
  readonly userId: string;
  /** The headers of a write of this person from the admin: JSON, the same origin and the session. */
  readonly headers: Record<string, string>;
}

/** Signs a person up and in, and answers the cookie of the session and the id of the person. */
export async function signIn(
  port: number | undefined,
  env: Record<string, string>,
  email = 'person@example.com',
): Promise<SignedIn> {
  const base = `http://127.0.0.1:${String(port)}`;
  const headers = {
    'content-type': 'application/json',
    origin: env['APP_URL'] ?? `http://localhost:${String(port)}`,
    'sec-fetch-site': 'same-origin',
  };
  const password = 'correct horse battery staple';
  const up = await fetch(`${base}/api/auth/sign-up/email`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email, password, name: 'Person' }),
  });
  const userId = String(pick(await up.json(), 'user', 'id'));
  const inn = await fetch(`${base}/api/auth/sign-in/email`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email, password }),
  });
  const cookie =
    inn.headers
      .getSetCookie()
      .find((line) => line.startsWith('__Host-bk_session='))
      ?.split(';')[0] ?? '';
  return { base, cookie, userId, headers: { ...headers, cookie } };
}

/** Reads a stream until the text has what `until` looks for, or until `ms` passed, and answers what it read. */
export async function readUntil(response: Response, until: RegExp, ms = 5000): Promise<string> {
  const reader = response.body?.getReader();
  const decoder = new TextDecoder();
  let text = '';
  const deadline = Date.now() + ms;
  while (!until.test(text) && Date.now() < deadline) {
    const chunk = await Promise.race([
      reader?.read(),
      new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), Math.max(1, deadline - Date.now()))),
    ]);
    if (chunk === undefined || chunk.done) break;
    text += decoder.decode(chunk.value, { stream: true });
  }
  reader?.releaseLock();
  return text;
}
