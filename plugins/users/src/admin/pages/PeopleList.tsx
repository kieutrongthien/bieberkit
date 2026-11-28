/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/pages/PeopleList.tsx
 * @description The people of the project: searched and filtered as one types, with their state, and the actions of each in its row (UI-27, UI-40, USR-01, USR-02).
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
  DataList,
  EmptyState,
  FilterBar,
  PageHeader,
  Pager,
  PersonCell,
  Refusal,
  StatusBadge,
  useAdminNavigate,
  useCan,
  useCursorList,
  useText,
  When,
} from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Flex, Select, Tag, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { DisableDialog } from '../components/DisableDialog.tsx';
import { NewPerson } from '../components/NewPerson.tsx';
import { readPerson, USERS } from '../lib/people.ts';
import type { Person } from '../lib/people.ts';
import { STATUS_TONES } from '../lib/status.ts';
import { usePeopleApi } from '../lib/usePeople.ts';
import { usePersonActions } from '../lib/usePersonActions.ts';

const SORTS = [
  ['-createdAt', 'users.sort.newest'],
  ['createdAt', 'users.sort.oldest'],
  ['name', 'users.sort.name'],
  ['email', 'users.sort.email'],
] as const;

export function PeopleList(): JSX.Element {
  const t = useText();
  const api = usePeopleApi();
  const navigate = useAdminNavigate();
  const manages = useCan('users.manage');
  const readsRoles = useCan('roles.read');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<string | undefined>();
  const [role, setRole] = useState<string | undefined>();
  const [sort, setSort] = useState('-createdAt');
  const [adding, setAdding] = useState(false);
  const roles = useQuery({ queryKey: ['users', 'roles'], queryFn: () => api.roles(), enabled: readsRoles });
  const list = useCursorList<Person>({
    path: USERS,
    query: { q, status, role, sort, pageSize: 20, withTotal: true },
    read: readPerson,
  });
  const { actionsOf, disabling, cancelDisable, disable, failure } = usePersonActions(list.refresh);
  const add = manages ? (
    <Button type="primary" onClick={() => setAdding(true)}>
      {t('users.add')}
    </Button>
  ) : undefined;
  const filtered = q !== '' || status !== undefined || role !== undefined;

  return (
    <>
      <PageHeader title={t('users.nav')} description={t('users.list.description')} actions={add} />
      <FilterBar
        search={{ label: t('users.search'), value: q, onChange: setQ }}
        filters={[
          {
            key: 'status',
            label: t('users.filter.status'),
            value: status,
            options: ['active', 'disabled', 'invited'].map((value) => ({ value, label: t(`users.status.${value}`) })),
            onChange: setStatus,
          },
          ...(readsRoles
            ? [
                {
                  key: 'role',
                  label: t('users.filter.role'),
                  value: role,
                  options: (roles.data ?? []).map((item) => ({ value: item.id, label: item.name })),
                  onChange: setRole,
                },
              ]
            : []),
        ]}
        extra={
          <Select
            aria-label={t('users.sort')}
            value={sort}
            onChange={setSort}
            options={SORTS.map(([value, label]) => ({ value, label: t(label) }))}
            style={{ minWidth: 170 }}
          />
        }
      />
      {failure === undefined ? null : <Refusal error={failure} />}
      <DataList<Person>
        label={t('users.list.label')}
        rows={list.rows}
        rowKey={(person) => person.id}
        rowLabel={(person) => person.name}
        rowActions={(person) => [
          {
            key: 'open',
            label: t('users.action.open'),
            onSelect: () => navigate('/users', { search: { user: person.id } }),
          },
          ...actionsOf(person).map((action) => ({ key: action.key, label: action.label, onSelect: action.run })),
        ]}
        loading={list.loading}
        error={list.error}
        onRetry={list.refresh}
        empty={
          <EmptyState
            title={t('users.empty')}
            text={filtered ? t('users.list.emptyText') : undefined}
            action={filtered ? undefined : add}
          />
        }
        columns={[
          {
            key: 'name',
            title: t('users.column.person'),
            render: (person) => (
              <PersonCell
                name={person.name}
                title={
                  <AdminLink to="/users" search={{ user: person.id }}>
                    {person.name}
                  </AdminLink>
                }
                secondary={person.email}
              />
            ),
          },
          {
            key: 'status',
            title: t('users.column.status'),
            render: (person) => (
              <StatusBadge tone={STATUS_TONES[person.status]}>{t(`users.status.${person.status}`)}</StatusBadge>
            ),
          },
          {
            key: 'roles',
            title: t('users.column.roles'),
            render: (person) =>
              person.roles.length === 0 ? (
                ''
              ) : (
                <Flex gap={4} wrap>
                  {person.roles.map((held) => (
                    <Tag key={held.id}>{held.name}</Tag>
                  ))}
                </Flex>
              ),
          },
          {
            key: 'factor',
            title: t('users.column.factor'),
            render: (person) =>
              person.mfaEnabled ? (
                <StatusBadge tone="success">{t('users.factor.on')}</StatusBadge>
              ) : (
                <Typography.Text type="secondary">{t('users.factor.off')}</Typography.Text>
              ),
          },
          {
            key: 'signedIn',
            title: t('users.column.signedIn'),
            render: (person) =>
              person.lastSignInAt === undefined ? (
                <Typography.Text type="secondary">{t('users.never')}</Typography.Text>
              ) : (
                <When at={person.lastSignInAt} />
              ),
          },
        ]}
      />
      {list.total === undefined || list.rows.length === 0 ? null : (
        <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
          {t('users.total', { total: list.total })}
        </Typography.Paragraph>
      )}
      <Pager list={list} />
      <DisableDialog name={disabling?.name} onCancel={cancelDisable} onDisable={disable} />
      {adding ? (
        <NewPerson
          roles={roles.data ?? []}
          onClose={() => setAdding(false)}
          onCreated={() => {
            setAdding(false);
            list.refresh();
          }}
        />
      ) : null}
    </>
  );
}
