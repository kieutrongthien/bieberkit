/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/tabs/PersonRoles.tsx
 * @description The roles of a person, which are given and taken in the screens of roles (UI-27, ROL-05).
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

import { AdminLink, EmptyState, useCan, useText } from '@bieberkit/admin-antd';
import type { JSX } from 'react';
import type { Person } from '../lib/people.ts';

export function PersonRoles(props: { readonly person: Person }): JSX.Element {
  const t = useText();
  const readsRoles = useCan('roles.read');
  const { roles } = props.person;
  const manage = readsRoles ? <AdminLink to="/roles">{t('users.person.manageRoles')}</AdminLink> : undefined;
  if (roles.length === 0)
    return <EmptyState title={t('users.person.noRoles')} text={t('users.person.noRolesText')} action={manage} />;
  return (
    <>
      <ul className="bk-plain-list">
        {roles.map((role) => (
          <li key={role.id}>
            {readsRoles ? (
              <AdminLink to="/roles" search={{ role: role.id }}>
                {role.name}
              </AdminLink>
            ) : (
              role.name
            )}
          </li>
        ))}
      </ul>
      {manage}
    </>
  );
}
