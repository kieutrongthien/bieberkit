/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/pages/PeopleList.tsx
 * @description The people of the project in the advanced table: searched, filtered, sorted, with saved views, chosen for an action on many, and exported (UI-27, UI-40, USR-01, USR-02).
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
  BulkResult,
  DataList,
  EmptyState,
  ExportButton,
  FilterBar,
  ImportButton,
  PageHeader,
  Pager,
  PersonCell,
  Refusal,
  SavedViews,
  StatusBadge,
  TableSettings,
  useAdminNavigate,
  useAdminSearch,
  useCan,
  useCursorList,
  useSelection,
  useTableLayout,
  useText,
  When,
} from '@bieberkit/admin-antd';
import type { BulkOutcomes, DataColumn } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Flex, Tag, Typography } from 'antd';
import { useMemo, useState } from 'react';
import type { JSX } from 'react';
import { BulkPeople } from '../components/BulkPeople.tsx';
import { DisableDialog } from '../components/DisableDialog.tsx';
import { NewPerson } from '../components/NewPerson.tsx';
import { sinceOf } from '../lib/filters.ts';
import { readPerson, USERS } from '../lib/people.ts';
import type { Person } from '../lib/people.ts';
import { STATUS_TONES } from '../lib/status.ts';
import { usePeopleApi } from '../lib/usePeople.ts';
import { usePersonActions } from '../lib/usePersonActions.ts';

/** What the browser keeps the layout and the views of this table under. */
const TABLE = 'users';
const NEWEST = '-createdAt';
const ADDED_DAYS = ['7', '30', '90', '365'];

const keyOf = (person: Person): string => person.id;

export function PeopleList(): JSX.Element {
  const t = useText();
  const api = usePeopleApi();
  const navigate = useAdminNavigate();
  const manages = useCan('users.manage');
  const readsRoles = useCan('roles.read');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<string | undefined>();
  const [role, setRole] = useState<string | undefined>();
  const [verified, setVerified] = useState<string | undefined>();
  const [added, setAdded] = useState<string | undefined>();
  const [sort, setSort] = useState(NEWEST);
  // A link such as the one of the home page opens the page with the drawer of a new person.
  const { add: asked } = useAdminSearch();
  const [adding, setAdding] = useState(asked === '1' && manages);
  const [outcome, setOutcome] = useState<BulkOutcomes | undefined>();
  const { layout, setLayout, reset } = useTableLayout(TABLE);
  const roles = useQuery({ queryKey: ['users', 'roles'], queryFn: () => api.roles(), enabled: readsRoles });
  // The day that "the last 7 days" begins at is taken when the choice is made, so that the list is not asked for again and again.
  const createdFrom = useMemo(() => sinceOf(added, Date.now()), [added]);
  const filters = {
    q,
    status,
    role,
    emailVerified: verified === undefined ? undefined : verified === 'yes',
    createdFrom,
  };
  const query = { ...filters, sort };
  const list = useCursorList<Person>({
    path: USERS,
    query: { ...query, pageSize: layout.pageSize, withTotal: true },
    read: readPerson,
  });
  const selection = useSelection<Person>(keyOf, JSON.stringify(filters));
  const { actionsOf, disabling, cancelDisable, disable, failure } = usePersonActions(list.refresh);
  const add = manages ? (
    <Button type="primary" onClick={() => setAdding(true)}>
      {t('users.add')}
    </Button>
  ) : undefined;
  const filtered = Object.values(filters).some((value) => value !== undefined && value !== '');
  const none = <Typography.Text type="secondary">{t('users.never')}</Typography.Text>;

  const columns: DataColumn<Person>[] = [
    {
      key: 'name',
      title: t('users.column.person'),
      sortKey: 'name',
      text: (person) => person.name,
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
    // The email is under the name already, so the column of its own is for who wants to sort or compare by it.
    {
      key: 'email',
      title: t('users.column.email'),
      sortKey: 'email',
      hidden: true,
      text: (person) => person.email,
      render: (person) => person.email,
    },
    {
      key: 'status',
      title: t('users.column.status'),
      text: (person) => t(`users.status.${person.status}`),
      render: (person) => (
        <StatusBadge tone={STATUS_TONES[person.status]}>{t(`users.status.${person.status}`)}</StatusBadge>
      ),
    },
    {
      key: 'roles',
      title: t('users.column.roles'),
      text: (person) => person.roles.map((held) => held.name).join(', '),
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
      text: (person) => t(person.mfaEnabled ? 'users.factor.on' : 'users.factor.off'),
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
      text: (person) => person.lastSignInAt ?? '',
      render: (person) => (person.lastSignInAt === undefined ? none : <When at={person.lastSignInAt} />),
    },
    {
      key: 'createdAt',
      title: t('users.column.added'),
      sortKey: 'createdAt',
      text: (person) => person.createdAt,
      render: (person) => <When at={person.createdAt} />,
    },
  ];

  /** The filters as a saved view keeps them: the choices of the person, as texts. */
  const view = Object.fromEntries(
    Object.entries({ q, status, role, verified, added }).filter(
      (entry): entry is [string, string] => entry[1] !== undefined && entry[1] !== '',
    ),
  );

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
          {
            key: 'verified',
            label: t('users.filter.verified'),
            value: verified,
            options: ['yes', 'no'].map((value) => ({ value, label: t(`users.verified.${value}`) })),
            onChange: setVerified,
          },
          {
            key: 'added',
            label: t('users.filter.added'),
            value: added,
            options: ADDED_DAYS.map((value) => ({ value, label: t(`users.added.${value}`) })),
            onChange: setAdded,
          },
        ]}
        extra={
          <div className="bk-table-tools">
            <SavedViews
              table={TABLE}
              current={{ filters: view, sort }}
              onApply={(kept) => {
                setQ(kept.filters['q'] ?? '');
                setStatus(kept.filters['status']);
                setRole(kept.filters['role']);
                setVerified(kept.filters['verified']);
                setAdded(kept.filters['added']);
                setSort(kept.sort ?? NEWEST);
              }}
            />
            <TableSettings columns={columns} layout={layout} onChange={setLayout} onReset={reset} />
            {manages ? (
              <ImportButton
                definition="users.people"
                name={t('users.nav')}
                doneNote={t('users.import.invited')}
                onImported={list.refresh}
              />
            ) : null}
            <ExportButton definition="users.people" query={query} chosen={selection.rows.map(keyOf)} />
          </div>
        }
      />
      {failure === undefined ? null : <Refusal error={failure} />}
      <BulkResult outcome={outcome} onClose={() => setOutcome(undefined)} />
      <BulkPeople
        selection={selection}
        actionsOf={actionsOf}
        roles={roles.data ?? []}
        onDone={(done) => {
          setOutcome(done);
          list.refresh();
        }}
      />
      <DataList<Person>
        label={t('users.list.label')}
        rows={list.rows}
        rowKey={keyOf}
        rowLabel={(person) => person.name}
        rowActions={(person) => [
          {
            key: 'open',
            label: t('users.action.open'),
            onSelect: () => navigate('/users', { search: { user: person.id } }),
          },
          ...actionsOf(person).map((action) => ({ key: action.key, label: action.label, onSelect: action.run })),
        ]}
        layout={layout}
        sort={sort}
        onSort={(next) => setSort(next ?? NEWEST)}
        // Anyone who may see the people may choose some to export them; an action shows only to who may take it.
        selection={selection}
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
        columns={columns}
      />
      {list.total === undefined || list.rows.length === 0 ? null : (
        <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
          {t('users.total', { total: list.total })}
        </Typography.Paragraph>
      )}
      <Pager list={list} pageSize={layout.pageSize} onPageSize={(pageSize) => setLayout({ ...layout, pageSize })} />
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
