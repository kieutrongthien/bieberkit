/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/components/RoleForm.tsx
 * @description The form of a role: its name, its rules, and its permissions by module (ROL-02, ROL-03, UI-28).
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

import { Refusal, useAction, useText } from '@bieberkit/admin-antd';
import { Button, Checkbox, Form, Input, Skeleton } from 'antd';
import type { JSX } from 'react';
import type { Role, RoleInput } from '../lib/roles.ts';
import { usePermissions } from '../lib/useRoles.ts';
import { PermissionPicker } from './PermissionPicker.tsx';

export function RoleForm(props: {
  readonly role?: Role;
  readonly submit: (role: RoleInput) => Promise<void>;
  /** The note when it is saved. */
  readonly done: string;
  /** The text of the button. */
  readonly save: string;
  readonly readOnly?: boolean;
}): JSX.Element {
  const { role, readOnly = false } = props;
  const system = role?.system === true;
  const t = useText();
  const { run, busy, failure } = useAction();
  const permissions = usePermissions();
  if (permissions.isPending) return <Skeleton active />;
  if (permissions.isError) return <Refusal error={permissions.error} />;
  const initial: RoleInput = {
    name: role?.name ?? '',
    permissions: [...(role?.permissions ?? [])],
    requireMfa: role?.requireMfa ?? false,
    ipRestricted: role?.ipRestricted ?? false,
  };
  return (
    <>
      {failure === undefined ? null : <Refusal error={failure} />}
      <Form<RoleInput>
        name="bk-role"
        layout="vertical"
        initialValues={initial}
        disabled={readOnly}
        requiredMark={false}
        onFinish={(values) => void run(() => props.submit(values), props.done)}
      >
        <Form.Item label={t('roles.name')} name="name" rules={[{ required: true, max: 120 }]} style={{ maxWidth: 420 }}>
          <Input disabled={system || readOnly} />
        </Form.Item>
        <Form.Item name="requireMfa" valuePropName="checked" noStyle>
          <Checkbox>{t('roles.requireMfa')}</Checkbox>
        </Form.Item>
        <br />
        <Form.Item name="ipRestricted" valuePropName="checked" noStyle>
          <Checkbox disabled={system || readOnly}>{t('roles.ipRestricted')}</Checkbox>
        </Form.Item>
        <Form.Item label={t('roles.permissions')} name="permissions" style={{ marginTop: 16 }}>
          <PermissionPicker permissions={permissions.data} disabled={system || readOnly} />
        </Form.Item>
        {readOnly ? null : (
          <Button type="primary" htmlType="submit" loading={busy}>
            {props.save}
          </Button>
        )}
      </Form>
    </>
  );
}
