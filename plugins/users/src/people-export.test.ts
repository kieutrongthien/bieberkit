/**
 * BieberKit
 *
 * @file        plugins/users/src/people-export.test.ts
 * @description Tests of the file of the people: the language of its headers and of its sheet (IO-01, UI-05).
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

import { afterAll, expect, it } from 'vitest';
import { createTestApp } from '@bieberkit/testing';
import roles from '@bieberkit/plugin-roles';
import plugin from './index.ts';

const TRANSFERS = '/api/v1/transfers';
const NIL = '00000000-0000-0000-0000-000000000000';

const app = await createTestApp({
  modules: [roles.module, plugin.module],
  tenant: NIL,
  roles: { manager: ['users.read'] },
});
afterAll(() => app.close());

async function headersIn(language?: string): Promise<string | undefined> {
  const client = await app.actingAs(app.newUser(), ['manager']);
  const asked = await client.post(`${TRANSFERS}/exports`, {
    definition: 'users.people',
    format: 'csv',
    ...(language === undefined ? {} : { language }),
  });
  expect(asked.status, `answered ${JSON.stringify(asked.body)}`).toBe(202);
  await app.runOutbox();
  const id = String(Reflect.get(Object(asked.body['data']), 'id'));
  const done = Object((await client.get(`${TRANSFERS}/${id}`)).body['data']);
  const url = new URL(String(Reflect.get(Object(Reflect.get(done, 'file')), 'url')));
  const bytes = app.disk.files.get(decodeURIComponent(url.pathname.replace(/^\//, '')))?.bytes;
  return Buffer.from(bytes ?? new Uint8Array())
    .toString('utf8')
    .replace(/^﻿/, '')
    .split('\r\n')[0];
}

it('IO-01 UI-05 the headers are in the language that was asked for, and in English without one', async () => {
  expect(await headersIn()).toBe('Name,Email,State,Roles,Source,Second factor,Last sign in,Added');
  expect(await headersIn('vi')).toBe(
    'Tên,Email,Trạng thái,Vai trò,Nguồn,Xác thực hai lớp,Đăng nhập lần cuối,Ngày thêm',
  );
  expect(await headersIn('zh')).toBe('姓名,邮箱,状态,角色,来源,两步验证,上次登录,添加时间');
  // A language that the kind of data has no words in is answered in English.
  expect(await headersIn('fr')).toMatch(/^Name,Email,/);
});

it('IO-01 a language that is no language code is refused', async () => {
  const client = await app.actingAs(app.newUser(), ['manager']);
  for (const language of ['', 'x', '__proto__', 'constructor', 'english']) {
    const reply = await client.post(`${TRANSFERS}/exports`, { definition: 'users.people', format: 'csv', language });
    expect(reply.status, `answered ${JSON.stringify(language)}`).toBe(400);
  }
});
