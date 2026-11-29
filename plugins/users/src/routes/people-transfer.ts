/**
 * BieberKit
 *
 * @file        plugins/users/src/routes/people-transfer.ts
 * @description The people as data: the file of the people that an export writes, and the import that makes or adds to them with the rules of the user screens (IO-01, IO-06, ROL-08, ROL-09, DATA-19).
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

import type { UserListQuery, UserSort, UserStatus } from '@bieberkit/auth';
import { ValidationFailed } from '@bieberkit/http';
import { defineTransfer } from '@bieberkit/transfer';
import type { TransferDef } from '@bieberkit/transfer';
import { peopleImport } from './people-import.ts';
import { lookupOf, usersOf } from './shared.ts';

const STATUSES: readonly UserStatus[] = ['active', 'disabled', 'invited'];
const SORTS: readonly UserSort[] = ['createdAt', '-createdAt', 'name', '-name', 'email', '-email'];
const TEXTS = ['q', 'role', 'createdFrom', 'createdTo'] as const;

const refuse = (key: string, message: string): never => {
  throw new ValidationFailed([{ path: `query.${key}`, keyword: 'enum', message }]);
};

/** The query of the list of people, from the texts that an export carries. What the list would refuse is refused. */
function listQueryOf(query: Readonly<Record<string, string>>): UserListQuery {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(query)) {
    if (TEXTS.some((name) => name === key)) out[key] = value;
    else if (key === 'status') out[key] = STATUSES.find((item) => item === value) ?? refuse(key, 'is not a state');
    else if (key === 'sort') out[key] = SORTS.find((item) => item === value) ?? refuse(key, 'is not an order');
    else if (key === 'emailVerified') {
      if (value !== 'true' && value !== 'false') refuse(key, 'must be true or false');
      out[key] = value === 'true';
    } else refuse(key, 'is not taken here');
  }
  return out;
}

interface Person {
  readonly roles: readonly { readonly name: string }[];
}

/** A row of the file: the roles by their names. */
const rowOf = (person: Person): Readonly<Record<string, unknown>> =>
  Object.fromEntries([...Object.entries(person), ['roles', person.roles.map((role) => role.name)]]);

const isMissing = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'USERS_NOT_FOUND';

const column = (
  key: string,
  en: string,
  vi: string,
  zh: string,
  kind: 'text' | 'boolean' | 'dateTime' = 'text',
): TransferDef['columns'][number] => ({ key, label: { en, vi, zh }, kind });

export const peopleTransfer: TransferDef = defineTransfer({
  name: 'users.people',
  label: { en: 'People', vi: 'Người dùng', zh: '用户' },
  columns: [
    column('name', 'Name', 'Tên', '姓名'),
    column('email', 'Email', 'Email', '邮箱'),
    column('status', 'State', 'Trạng thái', '状态'),
    column('roles', 'Roles', 'Vai trò', '角色'),
    column('source', 'Source', 'Nguồn', '来源'),
    column('mfaEnabled', 'Second factor', 'Xác thực hai lớp', '两步验证', 'boolean'),
    column('lastSignInAt', 'Last sign in', 'Đăng nhập lần cuối', '上次登录', 'dateTime'),
    column('createdAt', 'Added', 'Ngày thêm', '添加时间', 'dateTime'),
  ],
  export: {
    permission: 'users.read',
    async reach(context) {
      const { groupIds } = await lookupOf(context);
      return groupIds === undefined ? undefined : groupIds.toSorted().join(',');
    },
    async read(input, context) {
      const lookup = await lookupOf(context);
      const users = await usersOf(context);
      const query = listQueryOf(input.query);
      if (input.ids !== undefined) {
        const rows: Readonly<Record<string, unknown>>[] = [];
        for (const id of input.ids) {
          try {
            rows.push(rowOf(await users.get(id, lookup)));
          } catch (error) {
            // A person outside the tenant or the groups of the caller is not in the file.
            if (!isMissing(error)) throw error;
          }
        }
        return { rows };
      }
      const page = await users.list({
        ...query,
        ...lookup,
        pageSize: input.limit,
        ...(input.cursor === undefined ? {} : { cursor: input.cursor }),
      });
      return {
        rows: page.data.map(rowOf),
        ...(page.nextCursor === null ? {} : { nextCursor: page.nextCursor }),
      };
    },
  },
  import: peopleImport,
});
