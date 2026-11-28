/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/pages/PersonDetail.tsx
 * @description The page of one person: their state and the usual actions at the head, and their profile, roles, groups, sessions and permissions (UI-27, UI-40).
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

import {
  AdminLink,
  Icon,
  PageHeader,
  Refusal,
  StatusBadge,
  useAdminNavigate,
  useAdminSearch,
  useCan,
  useText,
  When,
} from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Dropdown, Result, Skeleton, Tabs } from 'antd';
import type { JSX } from 'react';
import { DisableDialog } from '../components/DisableDialog.tsx';
import { STATUS_TONES } from '../lib/status.ts';
import { usePeopleApi } from '../lib/usePeople.ts';
import { usePersonActions } from '../lib/usePersonActions.ts';
import { PersonGroups } from '../tabs/PersonGroups.tsx';
import { PersonPermissions } from '../tabs/PersonPermissions.tsx';
import { PersonProfile } from '../tabs/PersonProfile.tsx';
import { PersonRoles } from '../tabs/PersonRoles.tsx';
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
  const refresh = (): void => void person.refetch();
  const { actionsOf, disabling, cancelDisable, disable, busy, failure } = usePersonActions(refresh);
  const back = { to: '/users', label: t('users.person.back') };
  if (person.isPending) return <Skeleton active />;
  if (person.isError) {
    return (
      <>
        <PageHeader title={t('users.nav')} back={back} />
        <Refusal error={person.error} />
      </>
    );
  }
  const found = person.data;
  if (found === null)
    return (
      <Result status="404" title={t('users.person.missing')} extra={<AdminLink to="/users">{back.label}</AdminLink>} />
    );
  const items = [
    {
      key: 'profile',
      label: t('users.person.tab.profile'),
      children: <PersonProfile person={found} refresh={refresh} />,
    },
    { key: 'roles', label: t('users.person.tab.roles'), children: <PersonRoles person={found} /> },
    { key: 'groups', label: t('users.person.tab.groups'), children: <PersonGroups person={found} refresh={refresh} /> },
    ...(endsSessions
      ? [{ key: 'sessions', label: t('users.person.tab.sessions'), children: <PersonSessions id={found.id} /> }]
      : []),
    { key: 'permissions', label: t('users.person.tab.permissions'), children: <PersonPermissions id={found.id} /> },
  ];
  const active = items.some((item) => item.key === tab) ? String(tab) : 'profile';
  const [usual, ...others] = actionsOf(found);
  return (
    <>
      <PageHeader
        back={back}
        title={found.name}
        badge={<StatusBadge tone={STATUS_TONES[found.status]}>{t(`users.status.${found.status}`)}</StatusBadge>}
        description={
          <>
            {found.email}
            {' · '}
            {found.lastSignInAt === undefined ? (
              t('users.person.neverSignedIn')
            ) : (
              <>
                {t('users.person.lastSignIn')} <When at={found.lastSignInAt} />
              </>
            )}
          </>
        }
        actions={
          usual === undefined ? undefined : (
            <>
              <Button disabled={busy} onClick={usual.run}>
                {usual.label}
              </Button>
              {others.length === 0 ? null : (
                <Dropdown
                  trigger={['click']}
                  placement="bottomRight"
                  menu={{
                    items: others.map((action) => ({ key: action.key, label: action.label })),
                    onClick: ({ key }) => others.find((action) => action.key === key)?.run(),
                  }}
                >
                  <Button
                    disabled={busy}
                    aria-haspopup="menu"
                    aria-label={t('users.action.more')}
                    icon={<Icon names={['more']} />}
                  />
                </Dropdown>
              )}
            </>
          )
        }
      />
      {failure === undefined ? null : <Refusal error={failure} />}
      <Tabs
        type="card"
        className="bk-tabs bk-tabs-wrap"
        destroyOnHidden
        activeKey={active}
        onChange={(next) => navigate('/users', { search: { user: found.id, tab: next }, replace: true })}
        items={items}
      />
      <DisableDialog name={disabling?.name} onCancel={cancelDisable} onDisable={disable} />
    </>
  );
}
