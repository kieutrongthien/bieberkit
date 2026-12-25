/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/shell/connection.test.ts
 * @description Tests of what the outcome of a query says about the connection (UI-19).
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

import { QueryClient } from '@tanstack/react-query';
import { expect, it } from 'vitest';
import type { ConnectionEvent } from '@bieberkit/admin-core';
import { connectionEventOf } from './connection.tsx';

it('UI-19 only the end of a request says something about the connection, not the start of one whose data is held', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const heard: (ConnectionEvent | undefined)[] = [];
  client.getQueryCache().subscribe((event) => {
    if (event.type === 'updated') heard.push(connectionEventOf(event.action, true));
  });
  const ask = (queryFn: () => Promise<string>): Promise<string> =>
    client.fetchQuery({ queryKey: ['rows'], queryFn, staleTime: 0 });
  await ask(async () => 'rows');
  expect(heard).toEqual([undefined, 'request-ok']);

  // The data of the first request is still held, so the query says "success" while this one runs.
  heard.length = 0;
  await expect(ask(() => Promise.reject(new TypeError('Failed to fetch')))).rejects.toThrow('Failed to fetch');
  expect(heard).toEqual([undefined, 'request-failed']);
});

it('UI-19 an answer that was on its way does not say that a browser without a network is back', () => {
  expect(connectionEventOf({ type: 'success' }, false)).toBeUndefined();
  expect(connectionEventOf({ type: 'success' }, true)).toBe('request-ok');
  expect(connectionEventOf({ type: 'error', error: new Error('refused') }, true)).toBeUndefined();
});
