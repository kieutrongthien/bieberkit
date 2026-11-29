/**
 * BieberKit
 *
 * @file        plugins/users/src/routes/people-import.ts
 * @description The import of people: each row is a person who is made or added to, with the rules of the user screens, and who is invited later (IO-06).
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

import { AuthRole, NIL_TENANT } from '@bieberkit/auth';
import { createAjv, issuesOf } from '@bieberkit/data/build';
import { runInUnitOfWork } from '@bieberkit/data/orm';
import { HttpError, ValidationFailed } from '@bieberkit/http';
import type { ImportContext, TransferContext, TransferImport } from '@bieberkit/transfer';
import { PEOPLE_MESSAGES } from './people-messages.ts';
import { lookupOf, usersOf } from './shared.ts';

// The rules of the body of the create route, so that a file is held to what the screen is held to.
const person = createAjv().compile({
  type: 'object',
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 120 },
    email: { type: 'string', format: 'email', maxLength: 254 },
  },
  required: ['email'],
});

/** Refuses one value of a row. `rule` and `params` are what the sentence of it in another language is found and filled by. */
const refuse = (key: string, rule: string, message: string, params: Readonly<Record<string, unknown>> = {}): never => {
  throw new ValidationFailed([{ path: `body.${key}`, keyword: rule, message, params }]);
};

const textOf = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;

/** The names of a cell that holds several, divided by commas. */
const namesOf = (value: unknown): string[] =>
  (textOf(value) ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '');

/** The roles of the tenant with these names. Whether the caller may give them is asked where they are given (ROL-08). */
async function rolesNamed(context: TransferContext, names: readonly string[]): Promise<string[]> {
  if (names.length === 0) return [];
  const tenant = (context.tenantId ?? NIL_TENANT).toLowerCase();
  const roles = await runInUnitOfWork(context.services.database, (em) =>
    em.find(AuthRole, { tenant, name: { $in: [...names] } }),
  );
  return names.map(
    (name) =>
      roles.find((role) => role.name === name)?.id ??
      refuse('roles', 'USERS_ROLE_UNKNOWN', `There is no role "${name}".`, { role: name }),
  );
}

export const peopleImport: TransferImport = {
  permission: 'users.manage',
  messages: PEOPLE_MESSAGES,
  key: 'email',
  columns: [
    { key: 'name', label: { en: 'Name', vi: 'Tên', zh: '姓名' }, kind: 'text', required: true },
    { key: 'email', label: { en: 'Email', vi: 'Email', zh: '邮箱' }, kind: 'text', required: true },
    { key: 'roles', label: { en: 'Roles', vi: 'Vai trò', zh: '角色' }, kind: 'text' },
    { key: 'groups', label: { en: 'Groups', vi: 'Nhóm', zh: '分组' }, kind: 'text' },
  ],
  keyOf: (row) => textOf(row['email'])?.toLowerCase(),
  async write(row, context: ImportContext, within) {
    const { principal } = context;
    if (!person({ ...row, email: row['email'] ?? '' })) {
      throw new ValidationFailed(issuesOf(person.errors).map((issue) => ({ ...issue, path: `body.${issue.path}` })));
    }
    const email = String(row['email']);
    const name = textOf(row['name']);
    const lookup = await lookupOf(context);
    const users = await usersOf(context);
    const found = context.policy === 'fail' ? undefined : await users.findByEmail(email, lookup);
    if (found !== undefined && context.policy === 'skip') return 'skipped';
    const roles = await rolesNamed(context, namesOf(row['roles']));
    const groups = namesOf(row['groups']);
    const actorId = principal?.id ?? null;
    if (found !== undefined) {
      const changed = await users.merge({
        userId: found.id,
        ...(name === undefined ? {} : { name }),
        roles,
        groups,
        ...lookup,
        actorId,
        overrideExternal: await context.can('users.override-external'),
        within: (em) => within(em, 'updated'),
      });
      return changed ? 'updated' : 'skipped';
    }
    // A tenant sees the people who hold a role in it: without one the account would be made and then not found (DATA-19).
    const tenant = context.tenantId?.toLowerCase();
    if (tenant !== undefined && tenant !== NIL_TENANT && roles.length === 0) {
      throw new HttpError(
        'USERS_ROLE_REQUIRED',
        422,
        'A person added in a tenant needs a role of that tenant.',
        'Name at least one role.',
      );
    }
    // Somebody else may have the email, outside the reach of the caller: then the create refuses it, as the screen does.
    await users.create({
      name: name ?? refuse('name', 'required', 'A new person needs a name.'),
      email,
      inviteLater: true,
      roles,
      groups,
      ...lookup,
      actorId,
      within: (em) => within(em, 'created'),
    });
    return 'created';
  },
};
