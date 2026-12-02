/**
 * BieberKit
 *
 * @file        plugins/menus/src/admin/components/MenuForm.tsx
 * @description Edits menu links and their public order.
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

import { useAdminClient, useText } from '@bieberkit/admin-antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Form, Input, Space } from 'antd';
import type { JSX } from 'react';
import { readMenu } from '../lib/menu.ts';
import type { MenuInput } from '../lib/menu.ts';

interface Props {
  readonly url: string;
  readonly initial: MenuInput;
  readonly canManage: boolean;
}

export function MenuForm({ url, initial, canManage }: Props): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const query = useQueryClient();
  const [form] = Form.useForm<MenuInput>();
  const save = useMutation({
    mutationFn: async (body: MenuInput) => readMenu(await client.request('PUT', url, { body })),
    onSuccess: (menu) => {
      form.setFieldsValue(menu);
      query.setQueryData([url], menu);
    },
  });
  return (
    <Form<MenuInput>
      form={form}
      layout="vertical"
      initialValues={initial}
      disabled={!canManage || save.isPending}
      onFinish={(value) => {
        if (canManage) save.mutate(value);
      }}
      onValuesChange={() => save.reset()}
    >
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        <Form.List name="items">
          {(fields, { add, remove, move }) => (
            <>
              {fields.length === 0 && <p>{text('menus.empty')}</p>}
              {fields.map(({ key, name }) => (
                <Space key={key} wrap align="baseline">
                  <Form.Item
                    name={[name, 'label']}
                    label={text('menus.label')}
                    rules={[{ required: true, whitespace: true }]}
                  >
                    <Input maxLength={120} />
                  </Form.Item>
                  <Form.Item
                    name={[name, 'href']}
                    label={text('menus.href')}
                    rules={[{ required: true, whitespace: true }]}
                  >
                    <Input maxLength={2048} />
                  </Form.Item>
                  {canManage && (
                    <Space wrap>
                      <Button disabled={name === 0 || save.isPending} onClick={() => move(name, name - 1)}>
                        {text('menus.up')}
                      </Button>
                      <Button
                        disabled={name === fields.length - 1 || save.isPending}
                        onClick={() => move(name, name + 1)}
                      >
                        {text('menus.down')}
                      </Button>
                      <Button danger onClick={() => remove(name)}>
                        {text('menus.remove')}
                      </Button>
                    </Space>
                  )}
                </Space>
              ))}
              {canManage && (
                <Button disabled={fields.length >= 24 || save.isPending} onClick={() => add({ label: '', href: '' })}>
                  {text('menus.add')}
                </Button>
              )}
            </>
          )}
        </Form.List>
        {save.isError && <Alert type="error" showIcon title={save.error.message} />}
        {save.isSuccess && <Alert type="success" showIcon title={text('menus.saved')} />}
        {canManage && (
          <Button type="primary" htmlType="submit" loading={save.isPending}>
            {text('menus.save')}
          </Button>
        )}
      </Space>
    </Form>
  );
}
