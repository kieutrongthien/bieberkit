/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/pages/PeopleList.tsx
 * @description The people of the project: a search, the filters of state and role, the order, and adding one (USR-01, UI-27).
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

import { AdminLink, DataList, Pager, Refusal, useCan, useCursorList, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Flex, Input, Select, Tag, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { NewPerson } from '../components/NewPerson.tsx';
import { readPerson, USERS } from '../lib/people.ts';
import type { Person } from '../lib/people.ts';
import { useDate, usePeopleApi } from '../lib/usePeople.ts';

const SORTS = [
  ['-createdAt', 'users.sort.newest'],
  ['createdAt', 'users.sort.oldest'],
  ['name', 'users.sort.name'],
  ['email', 'users.sort.email'],
] as const;

export function PeopleList(): JSX.Element {
  const t = useText();
  const date = useDate();
  const api = usePeopleApi();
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

  return (
    <>
      {manages ? (
        <div className="bk-page-actions">
          <Button type="primary" onClick={() => setAdding(true)}>
            {t('users.add')}
          </Button>
        </div>
      ) : null}
      <Flex gap="small" wrap style={{ marginBottom: 16 }}>
        <Input.Search
          allowClear
          aria-label={t('users.search')}
          placeholder={t('users.search')}
          onSearch={setQ}
          style={{ maxWidth: 320 }}
        />
        <Select
          allowClear
          aria-label={t('users.filter.status')}
          placeholder={t('users.filter.status')}
          value={status ?? null}
          onChange={(value: string | null | undefined) => setStatus(value ?? undefined)}
          options={['active', 'disabled', 'invited'].map((value) => ({ value, label: t(`users.status.${value}`) }))}
          style={{ minWidth: 150 }}
        />
        {readsRoles ? (
          <Select
            allowClear
            aria-label={t('users.filter.role')}
            placeholder={t('users.filter.role')}
            value={role ?? null}
            onChange={(value: string | null | undefined) => setRole(value ?? undefined)}
            options={(roles.data ?? []).map((item) => ({ value: item.id, label: item.name }))}
            style={{ minWidth: 160 }}
          />
        ) : null}
        <Select
          aria-label={t('users.sort')}
          value={sort}
          onChange={setSort}
          options={SORTS.map(([value, label]) => ({ value, label: t(label) }))}
          style={{ minWidth: 170 }}
        />
      </Flex>
      {list.error === undefined ? null : <Refusal error={list.error} title={t('users.loadError')} />}
      {list.total === undefined ? null : (
        <Typography.Paragraph type="secondary">{t('users.total', { total: list.total })}</Typography.Paragraph>
      )}
      <DataList<Person>
        label={t('users.list.label')}
        rows={list.rows}
        rowKey={(person) => person.id}
        loading={list.loading}
        empty={t('users.empty')}
        columns={[
          {
            key: 'name',
            title: t('users.column.name'),
            render: (person) => (
              <AdminLink to="/users" search={{ user: person.id }}>
                {person.name}
              </AdminLink>
            ),
          },
          { key: 'email', title: t('users.column.email'), render: (person) => person.email },
          {
            key: 'status',
            title: t('users.column.status'),
            render: (person) => <Tag>{t(`users.status.${person.status}`)}</Tag>,
          },
          {
            key: 'roles',
            title: t('users.column.roles'),
            render: (person) => person.roles.map((r) => r.name).join(', '),
          },
          {
            key: 'factor',
            title: t('users.column.factor'),
            render: (person) => t(person.mfaEnabled ? 'users.factor.on' : 'users.factor.off'),
          },
          {
            key: 'signedIn',
            title: t('users.column.signedIn'),
            render: (person) => (person.lastSignInAt === undefined ? t('users.never') : date(person.lastSignInAt)),
          },
        ]}
      />
      <Pager list={list} />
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
