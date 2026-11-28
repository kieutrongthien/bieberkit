/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/tabs/PersonPermissions.tsx
 * @description What a person may do, by area and in words, with the roles that give each (UI-27, UI-39, ROL-09).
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

import { EmptyState, Refusal, StatusBadge, Technical, useCodeLabel, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from 'antd';
import type { JSX } from 'react';
import { byArea } from '../lib/permissions.ts';
import { usePeopleApi } from '../lib/usePeople.ts';

export function PersonPermissions(props: { readonly id: string }): JSX.Element {
  const t = useText();
  const label = useCodeLabel();
  const api = usePeopleApi();
  const permissions = useQuery({
    queryKey: ['users', 'permissions', props.id],
    queryFn: () => api.permissions(props.id),
  });
  if (permissions.isError) return <Refusal error={permissions.error} />;
  if (permissions.isPending) return <Skeleton active />;
  if (permissions.data.length === 0)
    return <EmptyState title={t('users.person.noPermissions')} text={t('users.person.noPermissionsText')} />;
  return (
    <>
      <div className="bk-areas">
        {byArea(permissions.data).map(([area, entries]) => (
          <section key={area} className="bk-area">
            <h2>{label('module', area)}</h2>
            <ul>
              {entries.map((entry) => (
                <li key={`${entry.permission}:${entry.condition ?? ''}`}>
                  <span>{label('permission', entry.permission)}</span>
                  {entry.condition === undefined ? null : (
                    <StatusBadge tone="warning">{t('users.permissions.limited')}</StatusBadge>
                  )}
                  <small>{t('users.permissions.from', { roles: entry.roles.join(', ') })}</small>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <Technical
        items={permissions.data.map((entry) => ({
          label: label('permission', entry.permission),
          value: entry.condition === undefined ? entry.permission : `${entry.permission} ${entry.condition}`,
        }))}
      />
    </>
  );
}
