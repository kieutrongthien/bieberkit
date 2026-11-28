/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/tabs/PersonPermissions.tsx
 * @description What a person may do, and which of their roles gives it (ROL-05, UI-27).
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

import { DataList, Refusal, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Typography } from 'antd';
import type { JSX } from 'react';
import type { EffectivePermission } from '../lib/people.ts';
import { usePeopleApi } from '../lib/usePeople.ts';

export function PersonPermissions(props: { readonly id: string }): JSX.Element {
  const t = useText();
  const api = usePeopleApi();
  const permissions = useQuery({
    queryKey: ['users', 'permissions', props.id],
    queryFn: () => api.permissions(props.id),
  });
  if (permissions.isError) return <Refusal error={permissions.error} />;
  return (
    <DataList<EffectivePermission>
      label={t('users.person.tab.permissions')}
      rows={permissions.data ?? []}
      rowKey={(entry) => `${entry.permission}:${entry.condition ?? ''}`}
      loading={permissions.isPending}
      empty={t('users.person.noPermissions')}
      columns={[
        { key: 'permission', title: t('users.column.permission'), render: (entry) => entry.permission },
        { key: 'from', title: t('users.column.from'), render: (entry) => entry.roles.join(', ') },
        {
          key: 'condition',
          title: t('users.column.condition'),
          render: (entry) =>
            entry.condition === undefined ? '' : <Typography.Text code>{entry.condition}</Typography.Text>,
        },
      ]}
    />
  );
}
