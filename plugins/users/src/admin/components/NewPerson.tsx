/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/components/NewPerson.tsx
 * @description The drawer that adds a person: who they are, how they get in and what they may do (UI-27, USR-03, USR-10).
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

import { Refusal, useAction, useAdminNavigate, useText } from '@bieberkit/admin-antd';
import { Button, Drawer, Flex, Form, Input, Radio, Select } from 'antd';
import type { JSX } from 'react';
import { passwordProblem } from '../lib/rules.ts';
import type { RoleRef } from '../lib/people.ts';
import { usePeopleApi } from '../lib/usePeople.ts';

interface Values {
  readonly name: string;
  readonly email: string;
  readonly how: 'invite' | 'password';
  readonly password?: string;
  readonly roles?: readonly string[];
  readonly groups?: readonly string[];
}

export function NewPerson(props: {
  readonly roles: readonly RoleRef[];
  readonly onClose: () => void;
  readonly onCreated: () => void;
}): JSX.Element {
  const t = useText();
  const api = usePeopleApi();
  const navigate = useAdminNavigate();
  const { run, busy, failure } = useAction();
  const [form] = Form.useForm<Values>();
  const how = Form.useWatch('how', form) ?? 'invite';

  const create = async (values: Values): Promise<void> => {
    let made: string | undefined;
    const done = await run(async () => {
      const person = await api.create({
        name: values.name,
        email: values.email,
        ...(values.how === 'invite' ? { invite: true } : { password: values.password ?? '' }),
        roles: values.roles ?? [],
        groups: values.groups ?? [],
      });
      made = person?.id;
    }, t('users.new.created'));
    if (!done) return;
    props.onCreated();
    if (made !== undefined) navigate('/users', { search: { user: made } });
  };

  return (
    <Drawer
      open
      title={t('users.new.title')}
      onClose={props.onClose}
      size="default"
      footer={
        <Flex justify="flex-end" gap="small">
          <Button onClick={props.onClose}>{t('users.cancel')}</Button>
          <Button type="primary" loading={busy} onClick={() => form.submit()}>
            {t('users.new.create')}
          </Button>
        </Flex>
      }
    >
      {failure === undefined ? null : <Refusal error={failure} />}
      <Form<Values>
        form={form}
        layout="vertical"
        name="bk-new-person"
        initialValues={{ how: 'invite' }}
        onFinish={(values) => void create(values)}
        requiredMark={false}
      >
        <h2 className="bk-drawer-heading">{t('users.new.section.who')}</h2>
        <Form.Item label={t('users.new.name')} name="name" rules={[{ required: true, max: 120 }]}>
          <Input autoFocus />
        </Form.Item>
        <Form.Item label={t('users.auth.email')} name="email" rules={[{ required: true, type: 'email' }]}>
          <Input />
        </Form.Item>
        <h2 className="bk-drawer-heading">{t('users.new.section.signIn')}</h2>
        <Form.Item name="how">
          <Radio.Group aria-label={t('users.new.section.signIn')} vertical>
            <Radio value="invite">{t('users.new.invite')}</Radio>
            <Radio value="password">{t('users.new.password')}</Radio>
          </Radio.Group>
        </Form.Item>
        {how === 'password' ? (
          <Form.Item
            label={t('users.auth.password')}
            name="password"
            extra={t('users.password.rule')}
            rules={[
              { required: true },
              {
                validator: async (_rule, value: unknown) => {
                  const problem = typeof value === 'string' && value !== '' ? passwordProblem(value) : undefined;
                  if (problem !== undefined) throw new Error(t(`users.password.${problem}`));
                },
              },
            ]}
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>
        ) : null}
        <h2 className="bk-drawer-heading">{t('users.new.section.access')}</h2>
        {props.roles.length === 0 ? null : (
          <Form.Item label={t('users.new.roles')} name="roles">
            <Select mode="multiple" options={props.roles.map((role) => ({ value: role.id, label: role.name }))} />
          </Form.Item>
        )}
        <Form.Item label={t('users.new.groups')} name="groups" extra={t('users.new.groupsHelp')}>
          <Select mode="tags" open={false} suffixIcon={null} />
        </Form.Item>
        {/* The button of the footer is outside the form, so this one lets Enter send it. */}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </Form>
    </Drawer>
  );
}
