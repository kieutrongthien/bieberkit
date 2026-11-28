/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/components/RoleForm.tsx
 * @description The form of a role, new or being changed: a change is saved from the bar that shows while there is one (UI-28, UI-40).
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

import { FormSection, Refusal, SaveBar, useAction, useText } from '@bieberkit/admin-antd';
import { Button, Checkbox, Form, Input, Skeleton } from 'antd';
import type { JSX } from 'react';
import { same } from '../lib/roles.ts';
import type { Role, RoleInput } from '../lib/roles.ts';
import { usePermissions } from '../lib/useRoles.ts';
import { PermissionList } from './PermissionList.tsx';
import { PermissionPicker } from './PermissionPicker.tsx';

export function RoleForm(props: {
  /** The role that is changed. Without it the form makes a new one. */
  readonly role?: Role;
  readonly submit: (role: RoleInput) => Promise<void>;
  /** The note when it is saved. */
  readonly done: string;
  /** The text of the button that makes a new role. A change is saved from the bar. */
  readonly save?: string;
}): JSX.Element {
  const { role } = props;
  const system = role?.system === true;
  const t = useText();
  const { run, busy, failure } = useAction();
  const permissions = usePermissions();
  const [form] = Form.useForm<RoleInput>();
  // Only the fields that are drawn are in these values: a built-in role has its rule of the second factor alone.
  const held: Partial<RoleInput> | undefined = Form.useWatch([], form);
  if (permissions.isPending) return <Skeleton active />;
  if (permissions.isError) return <Refusal error={permissions.error} />;
  const initial: RoleInput = {
    name: role?.name ?? '',
    permissions: [...(role?.permissions ?? [])],
    requireMfa: role?.requireMfa ?? false,
    ipRestricted: role?.ipRestricted ?? false,
  };
  const dirty = role !== undefined && held !== undefined && !same(initial, held);
  return (
    <>
      {failure === undefined ? null : <Refusal error={failure} />}
      <Form<RoleInput>
        form={form}
        name="bk-role"
        layout="vertical"
        initialValues={initial}
        requiredMark={false}
        onFinish={(values) => void run(() => props.submit({ ...initial, ...values }), props.done)}
      >
        <FormSection title={t('roles.section.role')} description={t('roles.section.role.help')}>
          {system ? (
            <dl className="bk-facts">
              <div>
                <dt>{t('roles.name')}</dt>
                <dd>{initial.name}</dd>
              </div>
              <div>
                <dt>{t('roles.ipRestricted.short')}</dt>
                <dd>{t(initial.ipRestricted ? 'roles.rule.on' : 'roles.rule.off')}</dd>
              </div>
            </dl>
          ) : (
            <Form.Item label={t('roles.name')} name="name" rules={[{ required: true, max: 120 }]}>
              <Input />
            </Form.Item>
          )}
          <Form.Item name="requireMfa" valuePropName="checked" noStyle>
            <Checkbox>{t('roles.requireMfa')}</Checkbox>
          </Form.Item>
          {system ? null : (
            <div>
              <Form.Item name="ipRestricted" valuePropName="checked" noStyle>
                <Checkbox>{t('roles.ipRestricted')}</Checkbox>
              </Form.Item>
            </div>
          )}
        </FormSection>
        <FormSection title={t('roles.section.permissions')} description={t('roles.section.permissions.help')}>
          {system ? (
            <PermissionList permissions={initial.permissions} />
          ) : (
            <Form.Item name="permissions" noStyle>
              <PermissionPicker permissions={permissions.data} />
            </Form.Item>
          )}
        </FormSection>
        {role === undefined ? (
          <Button type="primary" htmlType="submit" loading={busy}>
            {props.save}
          </Button>
        ) : null}
      </Form>
      {role === undefined ? null : (
        <SaveBar dirty={dirty} busy={busy} onSave={() => form.submit()} onDiscard={() => form.resetFields()} />
      )}
    </>
  );
}
