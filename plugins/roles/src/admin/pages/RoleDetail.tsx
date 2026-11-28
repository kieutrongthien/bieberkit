/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/pages/RoleDetail.tsx
 * @description One role: its permissions and rules, its members, a copy of it, and deleting it with the role that takes its members (ROL-03 to ROL-06, UI-28).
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
  PageHeader,
  Refusal,
  StatusBadge,
  Technical,
  useAction,
  useAdminNavigate,
  useAdminSearch,
  useCan,
  useCodeLabel,
  useText,
} from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Form, Input, Modal, Result, Select, Skeleton, Tabs, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { RoleFacts } from '../components/RoleFacts.tsx';
import { RoleForm } from '../components/RoleForm.tsx';
import { changesOf } from '../lib/roles.ts';
import type { Role } from '../lib/roles.ts';
import { useRolesApi } from '../lib/useRoles.ts';
import { RoleMembers } from '../tabs/RoleMembers.tsx';

function Remove(props: { readonly role: Role; readonly onClose: () => void }): JSX.Element {
  const { role } = props;
  const t = useText();
  const api = useRolesApi();
  const navigate = useAdminNavigate();
  const { run, busy, failure } = useAction();
  const roles = useQuery({ queryKey: ['roles', 'list'], queryFn: () => api.list() });
  const members = role.memberCount ?? 0;
  const remove = async (reassignTo?: string): Promise<void> => {
    if (await run(() => api.remove(role.id, reassignTo), t('roles.deleted'))) navigate('/roles', { replace: true });
  };
  return (
    <Modal open title={t('roles.delete.title', { name: role.name })} footer={null} onCancel={props.onClose}>
      {failure === undefined ? null : <Refusal error={failure} />}
      <Form
        name="bk-delete-role"
        layout="vertical"
        requiredMark={false}
        onFinish={(values: { reassignTo?: string }) => void remove(values.reassignTo)}
      >
        <Typography.Paragraph>
          {members === 0 ? t('roles.delete.nobody') : t('roles.delete.reassign', { count: members })}
        </Typography.Paragraph>
        {members === 0 ? null : (
          <Form.Item label={t('roles.delete.to')} name="reassignTo" rules={[{ required: true }]}>
            <Select
              loading={roles.isPending}
              options={(roles.data ?? [])
                .filter((other) => other.id !== role.id)
                .map((other) => ({ value: other.id, label: other.name }))}
            />
          </Form.Item>
        )}
        <Button danger type="primary" htmlType="submit" loading={busy}>
          {t('roles.delete')}
        </Button>
      </Form>
    </Modal>
  );
}

export function RoleDetail(props: { readonly id: string }): JSX.Element {
  const t = useText();
  const label = useCodeLabel();
  const api = useRolesApi();
  const navigate = useAdminNavigate();
  const manages = useCan('roles.manage');
  const { tab } = useAdminSearch();
  const [dialog, setDialog] = useState<'copy' | 'delete' | undefined>();
  const copy = useAction();
  const role = useQuery({
    queryKey: ['roles', 'role', props.id],
    queryFn: async () => (await api.get(props.id)) ?? null,
  });
  const back = <AdminLink to="/roles">{t('roles.back')}</AdminLink>;
  if (role.isPending) return <Skeleton active />;
  if (role.isError) {
    return (
      <>
        {back}
        <Refusal error={role.error} />
      </>
    );
  }
  const found = role.data;
  if (found === null) return <Result status="404" title={t('roles.missing')} extra={back} />;
  const items = [
    {
      key: 'permissions',
      label: t('roles.tab.permissions'),
      children: (
        <>
          {manages ? (
            <RoleForm
              key={JSON.stringify(found)}
              role={found}
              done={t('roles.saved')}
              submit={async (input) => {
                await api.change(found.id, changesOf(found, input));
                await role.refetch();
              }}
            />
          ) : (
            <RoleFacts role={found} />
          )}
          <Technical
            items={[
              { label: t('roles.id'), value: found.id },
              ...found.permissions.map((name) => ({ label: label('permission', name), value: name })),
            ]}
          />
        </>
      ),
    },
    {
      key: 'members',
      label: t('roles.tab.members', { count: found.memberCount ?? 0 }),
      children: <RoleMembers role={found} refresh={() => void role.refetch()} />,
    },
  ];
  const duplicate = async (name: string): Promise<void> => {
    let made: string | undefined;
    const done = await copy.run(async () => {
      made = (await api.duplicate(found.id, name))?.id;
    }, t('roles.copied'));
    if (done && made !== undefined) {
      setDialog(undefined);
      navigate('/roles', { search: { role: made } });
    }
  };
  const actions = (
    <>
      <Button onClick={() => setDialog('copy')}>{t('roles.duplicate')}</Button>
      {found.system ? null : (
        <Button danger onClick={() => setDialog('delete')}>
          {t('roles.delete')}
        </Button>
      )}
    </>
  );
  return (
    <>
      <PageHeader
        title={found.name}
        back={{ to: '/roles', label: t('roles.back') }}
        {...(found.system
          ? { badge: <StatusBadge tone="neutral">{t('roles.system')}</StatusBadge>, description: t('roles.systemNote') }
          : {})}
        {...(manages ? { actions } : {})}
      />
      <Tabs
        type="card"
        className="bk-tabs bk-tabs-wrap"
        destroyOnHidden
        activeKey={tab === 'members' ? 'members' : 'permissions'}
        onChange={(next) => navigate('/roles', { search: { role: found.id, tab: next }, replace: true })}
        items={items}
      />
      <Modal
        open={dialog === 'copy'}
        title={t('roles.duplicate.title', { name: found.name })}
        footer={null}
        destroyOnHidden
        onCancel={() => setDialog(undefined)}
      >
        {copy.failure === undefined ? null : <Refusal error={copy.failure} />}
        <Form
          name="bk-copy-role"
          layout="vertical"
          requiredMark={false}
          initialValues={{ name: t('roles.duplicate.name', { name: found.name }) }}
          onFinish={(values: { name: string }) => void duplicate(values.name)}
        >
          <Form.Item label={t('roles.name')} name="name" rules={[{ required: true, max: 120 }]}>
            <Input autoFocus />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={copy.busy}>
            {t('roles.duplicate')}
          </Button>
        </Form>
      </Modal>
      {dialog === 'delete' ? <Remove role={found} onClose={() => setDialog(undefined)} /> : null}
    </>
  );
}
