/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/pages/PersonDetail.tsx
 * @description One person: their name and state, and the tabs of their profile, roles, groups, sessions and permissions, which the address names (UI-27).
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

import { AdminLink, Refusal, useAdminNavigate, useAdminSearch, useCan, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Flex, Result, Skeleton, Tabs, Tag, Typography } from 'antd';
import type { JSX } from 'react';
import { usePeopleApi } from '../lib/usePeople.ts';
import { PersonGroups } from '../tabs/PersonGroups.tsx';
import { PersonPermissions } from '../tabs/PersonPermissions.tsx';
import { PersonProfile } from '../tabs/PersonProfile.tsx';
import { PersonSessions } from '../tabs/PersonSessions.tsx';

export function PersonDetail(props: { readonly id: string }): JSX.Element {
  const t = useText();
  const api = usePeopleApi();
  const navigate = useAdminNavigate();
  const { tab } = useAdminSearch();
  const endsSessions = useCan('users.revoke-sessions');
  const person = useQuery({
    queryKey: ['users', 'person', props.id],
    queryFn: async () => (await api.get(props.id)) ?? null,
  });
  const back = <AdminLink to="/users">{t('users.person.back')}</AdminLink>;
  if (person.isPending) return <Skeleton active />;
  if (person.isError) {
    return (
      <>
        {back}
        <Refusal error={person.error} />
      </>
    );
  }
  const found = person.data;
  if (found === null) return <Result status="404" title={t('users.person.missing')} extra={back} />;
  const refresh = (): void => void person.refetch();
  const items = [
    {
      key: 'profile',
      label: t('users.person.tab.profile'),
      children: <PersonProfile person={found} refresh={refresh} />,
    },
    {
      key: 'roles',
      label: t('users.person.tab.roles'),
      children: (
        <>
          <Typography.Paragraph>
            {found.roles.length === 0
              ? t('users.person.noRoles')
              : found.roles.map((role) => <Tag key={role.id}>{role.name}</Tag>)}
          </Typography.Paragraph>
          <AdminLink to="/roles">{t('users.person.manageRoles')}</AdminLink>
        </>
      ),
    },
    { key: 'groups', label: t('users.person.tab.groups'), children: <PersonGroups person={found} refresh={refresh} /> },
    ...(endsSessions
      ? [{ key: 'sessions', label: t('users.person.tab.sessions'), children: <PersonSessions id={found.id} /> }]
      : []),
    { key: 'permissions', label: t('users.person.tab.permissions'), children: <PersonPermissions id={found.id} /> },
  ];
  const active = items.some((item) => item.key === tab) ? String(tab) : 'profile';
  return (
    <>
      {back}
      <Flex gap="small" align="center" wrap style={{ margin: '8px 0' }}>
        <Typography.Title level={2} style={{ margin: 0 }}>
          {found.name}
        </Typography.Title>
        <Tag>{t(`users.status.${found.status}`)}</Tag>
      </Flex>
      <Typography.Paragraph type="secondary">{found.email}</Typography.Paragraph>
      <Tabs
        type="card"
        className="bk-tabs bk-tabs-wrap"
        destroyOnHidden
        activeKey={active}
        onChange={(next) => navigate('/users', { search: { user: found.id, tab: next }, replace: true })}
        items={items}
      />
    </>
  );
}
