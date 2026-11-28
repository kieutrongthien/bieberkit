/**
 * BieberKit
 *
 * @file        tools/transfer-import-messages.dialects.test.ts
 * @description Tests of the sentences of an import: what is wrong with a row is said in the language of the admin, in the list of problems and in the file of the failed rows, for the schema, the cells, the database, the rights and the rules of people (IO-02, UI-40).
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
import { createRole } from '../packages/auth/src/index.ts';
import { defineModule } from '../packages/core/src/index.ts';
import { defineEntity, f, uuid7 } from '../packages/data/src/index.ts';
import { createTestApp, describeDialects } from '../packages/testing/src/index.ts';
import type { Client, Reply, TestApp } from '../packages/testing/src/index.ts';
import users from '../plugins/users/src/index.ts';

const TRANSFERS = '/api/v1/transfers';
const IMPORTS = `${TRANSFERS}/imports`;
const THINGS = '/api/v1/shop/things';
const PEOPLE = '/api/v1/users/users';
const TENANT = '01900000-0000-7000-8000-0000000000aa';

const Category = defineEntity({
  name: 'shop.Category',
  table: 'shop_categories',
  tenant: true,
  fields: { id: f.id(), name: f.string({ max: 60 }) },
  permissions: { read: 'shop.read' },
  api: { list: true },
});

const Thing = defineEntity({
  name: 'shop.Thing',
  table: 'shop_things',
  tenant: true,
  importKey: 'code',
  fields: {
    id: f.id(),
    code: f.string({ min: 2, max: 10 }).unique(),
    owner: f.string({ max: 36 }).optional().index(),
    email: f.email().optional(),
    colour: f.oneOf(['red', 'blue']).optional(),
    day: f.date().optional(),
    seen: f.dateTime().optional(),
    stock: f.int({ min: 0, max: 10 }).optional(),
    price: f.money({ currency: 'USD' }).optional(),
    category: f.belongsTo(() => Category).optional(),
  },
  permissions: { read: 'shop.read', create: 'shop.create', update: 'shop.update' },
  api: { list: true, get: true, create: true, update: true },
});

const shop = defineModule({
  name: 'shop',
  entities: [Category, Thing],
  scopedPermissions: {
    'shop.update-own': { subject: 'shop.Thing', action: 'update', when: (user) => ({ owner: user.id }) },
  },
});

const ROLES = {
  editor: ['shop.read', 'shop.create', 'shop.update'],
  ownEditor: ['shop.read', 'shop.create', 'shop.update-own'],
  manager: ['users.read', 'users.manage'],
};

interface Problem {
  readonly row: number;
  readonly column?: string;
  readonly code: string;
  readonly message: string;
}

interface Checked {
  readonly state: string;
  readonly counts?: Readonly<Record<string, number>>;
  readonly problems: readonly Problem[];
  readonly failedFile?: { readonly url: string };
}

const dataOf = (reply: Reply): Record<string, unknown> => Object(reply.body['data']);
const answer = (reply: Reply): string => `answered ${String(reply.status)} ${JSON.stringify(reply.body)}`;

async function drain(app: TestApp): Promise<void> {
  for (let turn = 0; turn < 100; turn += 1) if ((await app.runOutbox()) === 0) return;
  throw new Error('The outbox does not empty.');
}

/** A file that was sent for a transfer, with the language that the admin had, and read. */
async function sent(
  app: TestApp,
  client: Client,
  definition: string,
  language: string,
  lines: readonly string[],
): Promise<string> {
  const bytes = new TextEncoder().encode(`${lines.join('\r\n')}\r\n`);
  const reply = await client.post(IMPORTS, { definition, filename: 'rows.csv', size: bytes.length, language });
  expect(reply.status, `it answered ${answer(reply)}`).toBe(201);
  const id = String(dataOf(reply)['id']);
  const upload = Object(dataOf(reply)['upload']);
  await app.disk.upload(String(upload.url), Object(upload.headers), bytes);
  const confirmed = await client.post(`${IMPORTS}/${id}/uploaded`, {});
  expect(confirmed.status, `it answered ${answer(confirmed)}`).toBe(202);
  await drain(app);
  return id;
}

async function stepped(app: TestApp, client: Client, id: string, step: string, body: object): Promise<Checked> {
  const reply = await client.post(`${IMPORTS}/${id}/${step}`, body);
  expect(reply.status, `it answered ${answer(reply)}`).toBe(202);
  await drain(app);
  // The test reads what the API answers, and checks each part that it uses.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return dataOf(await client.get(`${TRANSFERS}/${id}`)) as unknown as Checked;
}

/** The text of the file of the failed rows, as the disk holds it. */
const failedText = (app: TestApp, checked: Checked): string => {
  const key = decodeURIComponent(new URL(checked.failedFile?.url ?? '').pathname.replace(/^\//, ''));
  return Buffer.from(app.disk.files.get(key)?.bytes ?? new Uint8Array()).toString('utf8');
};

/** The problems as `row column: message`. */
const lines = (checked: Checked): string[] =>
  checked.problems.map((problem) => `${String(problem.row)} ${problem.column ?? '-'}: ${problem.message}`);

const THING_HEADERS = 'code,email,colour,day,seen,stock,price,category,owner';
const THING_MAP = Object.fromEntries(
  THING_HEADERS.split(',').map((name, at) => [name === 'category' ? 'categoryId' : name, at]),
);
const NOWHERE = '01900000-0000-7000-8000-00000000dead';

/** One thing wrong in each row. The row of the header is 1. */
const WRONG = [
  THING_HEADERS,
  'A-2,not-an-address,,,,,,,',
  'a-code-that-is-too-long,,,,,,,,',
  'A-4,,green,,,,,,',
  'A-5,,,2026-02-30,,,,,',
  'A-6,,,,,11,,,',
  'A-7,,,,,,free,,',
  'A-8,,,,,,1.234 USD,,',
  ',x@example.com,,,,,,,',
  `A-10,,,,,,,${NOWHERE},`,
  'TAKEN,,,,,,,,',
  'A-12,,,,,,,,',
  'A-12,,,,,,,,',
  'A,,,,,,,,',
];

const SENTENCES: Readonly<Record<'vi' | 'zh', readonly string[]>> = {
  vi: [
    '2 email: Viết một địa chỉ email, ví dụ ten@example.com.',
    '3 code: Viết tối đa 10 ký tự.',
    '4 colour: Viết một trong các giá trị: red, blue.',
    '5 day: Viết ngày theo dạng YYYY-MM-DD, ví dụ 2026-03-09.',
    '6 stock: Viết một số không lớn hơn 10.',
    '7 price: Viết số tiền theo dạng 12.50 EUR.',
    '8 price.amount: Viết một số có tối đa 13 chữ số trước dấu chấm và 2 chữ số sau.',
    '9 code: Cần có giá trị này.',
    '10 -: Bản ghi được tham chiếu (shop.Category) không có, hoặc bạn không được xem.',
    '11 -: Đã có bản ghi mang giá trị này.',
    '13 code: Một dòng trước đó trong tệp có cùng giá trị.',
    '14 code: Viết ít nhất 2 ký tự.',
  ],
  zh: [
    '2 email: 请填写邮箱地址，例如 name@example.com。',
    '3 code: 最多填写 10 个字符。',
    '4 colour: 请填写以下值之一：red, blue。',
    '5 day: 请按 YYYY-MM-DD 填写日期，例如 2026-03-09。',
    '6 stock: 请填写不大于 10 的数字。',
    '7 price: 请按 12.50 EUR 的格式填写金额。',
    '8 price.amount: 请填写小数点前最多 13 位、小数点后最多 2 位的数字。',
    '9 code: 此值为必填项。',
    '10 -: 引用的记录（shop.Category）不存在，或你无权查看。',
    '11 -: 已存在具有相同值的记录。',
    '13 code: 文件中前面的某一行已有相同的值。',
    '14 code: 至少填写 2 个字符。',
  ],
};

describeDialects('IO-02 what is wrong with a row is said in the language of the admin', ({ open }) => {
  async function start(): Promise<{ app: TestApp; editor: Client }> {
    const app = await createTestApp({ open, modules: [users.module, shop], roles: ROLES, tenant: TENANT });
    const editor = await app.actingAs(app.newUser(), ['editor']);
    return { app, editor };
  }

  it('IO-02 the schema, the cells, the database and the file, in Vietnamese and then in Chinese', async () => {
    const { app, editor } = await start();
    const taken = await editor.post(THINGS, { code: 'TAKEN' });
    expect(taken.status, `it answered ${answer(taken)}`).toBe(201);
    const id = await sent(app, editor, 'shop.Thing', 'vi', WRONG);
    // A new import is checked in the language that it was sent with.
    const first = await stepped(app, editor, id, 'check', { mapping: THING_MAP, policy: 'fail' });
    expect(lines(first)).toEqual(SENTENCES.vi);
    const file = failedText(app, first);
    expect(file.split('\r\n')[0]).toContain('Lỗi');
    expect(file).toContain('email: Viết một địa chỉ email, ví dụ ten@example.com.');
    // The admin was changed to Chinese, and the file is checked again.
    const again = await stepped(app, editor, id, 'check', { mapping: THING_MAP, policy: 'fail', language: 'zh' });
    expect(lines(again)).toEqual(SENTENCES.zh);
    expect(failedText(app, again)).toContain('错误');
    // The run keeps the language of its check, also in its file.
    const ran = await stepped(app, editor, id, 'run', {});
    expect(ran).toMatchObject({ state: 'done', counts: { created: 1, failed: 12 } });
    expect(lines(ran)).toEqual(SENTENCES.zh);
    expect(failedText(app, ran)).toContain('code: 最多填写 10 个字符。');
    await app.close();
  });

  it('IO-02 a time with its offset, which the sentence of a bad time asks for, is imported', async () => {
    const { app, editor } = await start();
    const id = await sent(app, editor, 'shop.Thing', 'vi', ['code,seen', 'A-1,2026-03-09T08:30:00+07:00', 'A-2,soon']);
    const checked = await stepped(app, editor, id, 'check', { mapping: { code: 0, seen: 1 }, policy: 'fail' });
    expect(lines(checked)).toEqual(['3 seen: Viết ngày giờ kèm múi giờ, ví dụ 2026-03-09T08:30:00+07:00.']);
    await stepped(app, editor, id, 'run', {});
    const stored = await editor.get(`${THINGS}?pageSize=10`);
    expect(stored.body['data']).toMatchObject([{ code: 'A-1', seen: '2026-03-09T01:30:00.000Z' }]);
    await app.close();
  });

  it('IO-02 a row that the caller may not change is refused in their language', async () => {
    const { app, editor } = await start();
    await editor.post(THINGS, { code: 'THEIRS', owner: uuid7() });
    const own = await app.actingAs(app.newUser(), ['ownEditor']);
    const id = await sent(app, own, 'shop.Thing', 'vi', ['code,email', 'THEIRS,x@example.com']);
    const checked = await stepped(app, own, id, 'check', { mapping: { code: 0, email: 1 }, policy: 'overwrite' });
    expect(checked.problems, `it said ${JSON.stringify(checked.problems)}`).toHaveLength(1);
    expect(checked.problems[0]?.message).toBe(
      checked.problems[0]?.code === 'DATA_RECORD_NOT_FOUND'
        ? 'Bản ghi không tồn tại.'
        : 'Bạn không được phép làm việc này.',
    );
    await app.close();
  });

  it.each([
    {
      language: 'vi',
      sentences: [
        '2 roles: Không có vai trò "Ghost".',
        '3 name: Cần có giá trị này.',
        '4 -: Một vai trò chỉ được cấp những quyền mà chính bạn đang có.',
        '5 -: Đã có người dùng khác dùng email này.',
        '6 email: Viết một địa chỉ email, ví dụ ten@example.com.',
        '7 -: Người được thêm vào một tenant cần có một vai trò của tenant đó. Hãy ghi ít nhất một vai trò.',
      ],
      header: 'Vai trò: Không có vai trò ""Ghost"".',
    },
    {
      language: 'zh',
      sentences: [
        '2 roles: 没有名为“Ghost”的角色。',
        '3 name: 此值为必填项。',
        '4 -: 角色只能授予你自己拥有的权限。',
        '5 -: 已有其他用户使用此邮箱。',
        '6 email: 请填写邮箱地址，例如 name@example.com。',
        '7 -: 在租户中添加的人员需要该租户的角色。请至少填写一个角色。',
      ],
      header: '角色: 没有名为“Ghost”的角色。',
    },
  ])('IO-06 the rules of people, in $language, with the names of the columns in the file', async (expected) => {
    const { app } = await start();
    const admin = await app.actingAs(app.newUser(), ['admin']);
    const roleId = await createRole(app.db, { tenantId: TENANT, name: 'Viewer', permissions: ['users.read'] });
    await createRole(app.db, { tenantId: TENANT, name: 'Powerful', permissions: ['shop.delete'] });
    const made = await admin.post(PEOPLE, {
      name: 'There',
      email: 'there@example.com',
      password: 'correct horse battery staple',
      roles: [roleId],
    });
    expect(made.status, `it answered ${answer(made)}`).toBe(201);
    const manager = await app.actingAs(app.newUser(), ['manager']);
    const id = await sent(app, manager, 'users.people', expected.language, [
      'name,email,roles',
      'A,a@example.com,Ghost',
      ',b@example.com,Viewer',
      'C,c@example.com,Powerful',
      'There,there@example.com,Viewer',
      'E,not-an-address,Viewer',
      'F,f@example.com,',
    ]);
    const checked = await stepped(app, manager, id, 'check', {
      mapping: { name: 0, email: 1, roles: 2 },
      policy: 'fail',
    });
    expect(lines(checked)).toEqual(expected.sentences);
    expect(failedText(app, checked)).toContain(expected.header);
    await app.close();
  });
});
