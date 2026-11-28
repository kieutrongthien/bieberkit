/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/pages/RoleList.tsx
 * @description The roles of the project, and adding one (ROL-01, ROL-03, UI-28).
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

import { AdminLink, DataList, Refusal, useAdminNavigate, useCan, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Drawer, Flex, Tag } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { RoleForm } from '../components/RoleForm.tsx';
import type { Role } from '../lib/roles.ts';
import { useRolesApi } from '../lib/useRoles.ts';

export function RoleList(): JSX.Element {
  const t = useText();
  const api = useRolesApi();
  const navigate = useAdminNavigate();
  const manages = useCan('roles.manage');
  const [adding, setAdding] = useState(false);
  const roles = useQuery({ queryKey: ['roles', 'list'], queryFn: () => api.list() });
  return (
    <>
      {manages ? (
        <div className="bk-page-actions">
          <Button type="primary" onClick={() => setAdding(true)}>
            {t('roles.add')}
          </Button>
        </div>
      ) : null}
      {roles.isError ? <Refusal error={roles.error} title={t('roles.loadError')} /> : null}
      <DataList<Role>
        label={t('roles.list.label')}
        rows={roles.data ?? []}
        rowKey={(role) => role.id}
        loading={roles.isPending}
        empty={t('roles.empty')}
        columns={[
          {
            key: 'name',
            title: t('roles.column.name'),
            render: (role) => (
              <AdminLink to="/roles" search={{ role: role.id }}>
                {role.name}
              </AdminLink>
            ),
          },
          { key: 'permissions', title: t('roles.column.permissions'), render: (role) => role.permissions.length },
          {
            key: 'flags',
            title: t('roles.column.rules'),
            render: (role) => (
              <Flex gap={4} wrap>
                {role.system ? <Tag>{t('roles.system')}</Tag> : null}
                {role.requireMfa ? <Tag>{t('roles.requireMfa.short')}</Tag> : null}
                {role.ipRestricted ? <Tag>{t('roles.ipRestricted.short')}</Tag> : null}
              </Flex>
            ),
          },
        ]}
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
