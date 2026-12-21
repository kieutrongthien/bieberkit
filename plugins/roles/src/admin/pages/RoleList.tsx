/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/pages/RoleList.tsx
 * @description The list of roles: what each opens, how many hold it and its rules (UI-28, ROL-01).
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
  PageHeader,
  StatusBadge,
  useAdminNavigate,
  useCan,
  useCodeLabel,
  useText,
} from '@bieberkit/admin-antd';
import type { DataColumn } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Drawer, Flex, Tag, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { RoleForm } from '../components/RoleForm.tsx';
import { areasOf } from '../lib/roles.ts';
import type { Role } from '../lib/roles.ts';
import { useRolesApi } from '../lib/useRoles.ts';

export function RoleList(): JSX.Element {
  const t = useText();
  const label = useCodeLabel();
  const api = useRolesApi();
  const navigate = useAdminNavigate();
  const manages = useCan('roles.manage');
  const [adding, setAdding] = useState(false);
  const roles = useQuery({ queryKey: ['roles', 'list'], queryFn: () => api.list() });
  const add = manages ? (
    <Button type="primary" onClick={() => setAdding(true)}>
      {t('roles.add')}
    </Button>
  ) : undefined;
  const columns: DataColumn<Role>[] = [
    {
      key: 'name',
      title: t('roles.column.name'),
      render: (role) => (
        <Flex gap={8} align="center" wrap>
          <AdminLink to="/roles" search={{ role: role.id }}>
            {role.name}
          </AdminLink>
          {role.system ? <StatusBadge tone="neutral">{t('roles.system')}</StatusBadge> : null}
        </Flex>
      ),
    },
    {
      key: 'areas',
      title: t('roles.column.areas'),
      wrap: true,
      render: (role) =>
        role.permissions.length === 0 ? (
          <Typography.Text type="secondary">{t('roles.areas.none')}</Typography.Text>
        ) : (
          <Flex gap={4} wrap>
            {areasOf(role.permissions).map((area) => (
              <Tag key={area}>{label('module', area)}</Tag>
            ))}
          </Flex>
        ),
    },
    { key: 'members', title: t('roles.column.members'), render: (role) => role.memberCount ?? 0 },
    {
      key: 'rules',
      title: t('roles.column.rules'),
      render: (role) => (
        <Flex gap={4} wrap>
          {role.requireMfa ? <Tag>{t('roles.requireMfa.short')}</Tag> : null}
          {role.ipRestricted ? <Tag>{t('roles.ipRestricted.short')}</Tag> : null}
        </Flex>
      ),
    },
  ];
  return (
    <>
      <PageHeader
        title={t('roles.nav')}
        description={t('roles.description')}
        {...(add === undefined ? {} : { actions: add })}
      />
      <DataList<Role>
        label={t('roles.list.label')}
        rows={roles.data ?? []}
        rowKey={(role) => role.id}
        loading={roles.isPending}
        error={roles.error ?? undefined}
        onRetry={() => void roles.refetch()}
        empty={<EmptyState title={t('roles.empty')} text={t('roles.emptyText')} action={add} />}
        columns={columns}
      />
      {adding ? (
        <Drawer open title={t('roles.new.title')} size="large" onClose={() => setAdding(false)}>
          <RoleForm
            submit={async (input) => {
              const made = await api.create(input);
              if (made !== undefined) navigate('/roles', { search: { role: made.id } });
            }}
            done={t('roles.new.created')}
            save={t('roles.new.create')}
          />
        </Drawer>
      ) : null}
    </>
  );
}
