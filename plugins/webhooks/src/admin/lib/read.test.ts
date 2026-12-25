/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/admin/lib/read.test.ts
 * @description The admin of the webhooks reads every endpoint, page by page (WH-01).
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
import { allEndpoints } from './read.ts';

const row = (id: string) => ({ id, name: `Hook ${id}`, url: 'https://example.com', events: ['*'], enabled: true });

it('WH-01 the admin reads the endpoints of every page, in order', async () => {
  const asked: string[] = [];
  const pages: Record<string, unknown> = {
    '/api/v1/webhooks/endpoints?pageSize=100': { data: [row('c'), row('b')], meta: { nextCursor: 'b' } },
    '/api/v1/webhooks/endpoints?pageSize=100&cursor=b': { data: [row('a')], meta: { nextCursor: null } },
  };
  const found = await allEndpoints({
    request: (method, path) => {
      asked.push(`${method} ${path}`);
      return Promise.resolve(pages[path]);
    },
  });
  expect(found.map((each) => each.id)).toEqual(['c', 'b', 'a']);
  expect(asked).toEqual(Object.keys(pages).map((path) => `GET ${path}`));
});
