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

import { EmptyState, FormSection, Refusal, SaveBar, useAdminClient, useText } from '@bieberkit/admin-antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { App, Button, Form, Input, Space } from 'antd';
import { useState } from 'react';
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
  const { message } = App.useApp();
  const [form] = Form.useForm<MenuInput>();
  const [saved, setSaved] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const items: MenuInput['items'] | undefined = Form.useWatch('items', form);
  const save = useMutation({
    mutationFn: async (body: MenuInput) => readMenu(await client.request('PUT', url, { body })),
    onSuccess: (menu) => {
      setSaved(menu);
      form.setFieldsValue(menu);
      setDirty(false);
      query.setQueryData([url], menu);
      void message.success(text('menus.saved'));
    },
  });
  const change = () => {
    setDirty(true);
    save.reset();
  };
  return (
    <Form<MenuInput>
      form={form}
      layout="vertical"
      initialValues={initial}
      disabled={!canManage || save.isPending}
      onFinish={(value) => {
        if (canManage && !save.isPending) save.mutate(value);
      }}
      onValuesChange={change}
    >
      <FormSection title={text('menus.links')} description={text('menus.linksHelp')}>
        <Form.List name="items">
          {(fields, { add, remove, move }) => (
            <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
              {fields.length === 0 && <EmptyState title={text('menus.empty')} text={text('menus.emptyHelp')} />}
              {fields.map(({ key, name }) => (
                <div key={key} className="bk-area">
                  <h3>{text('menus.item', { number: name + 1 })}</h3>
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
                    extra={text('menus.pathHelp')}
                    rules={[{ required: true, whitespace: true }]}
                  >
                    <Input maxLength={2048} placeholder="/en/about" />
                  </Form.Item>
                  {canManage && (
                    <Space wrap>
                      <Button
                        size="small"
                        aria-label={text('menus.upNamed', { name: items?.[name]?.label || String(name + 1) })}
                        disabled={name === 0 || save.isPending}
                        onClick={() => {
                          move(name, name - 1);
                          change();
                        }}
                      >
                        {text('menus.up')}
                      </Button>
                      <Button
                        size="small"
                        aria-label={text('menus.downNamed', { name: items?.[name]?.label || String(name + 1) })}
                        disabled={name === fields.length - 1 || save.isPending}
                        onClick={() => {
                          move(name, name + 1);
                          change();
                        }}
                      >
                        {text('menus.down')}
                      </Button>
                      <Button
                        size="small"
                        danger
                        aria-label={text('menus.removeNamed', { name: items?.[name]?.label || String(name + 1) })}
                        onClick={() => {
                          remove(name);
                          change();
                        }}
                      >
                        {text('menus.remove')}
                      </Button>
                    </Space>
                  )}
                </div>
              ))}
              {canManage && (
                <Button
                  type="dashed"
                  block
                  disabled={fields.length >= 24 || save.isPending}
                  onClick={() => {
                    add({ label: '', href: '' });
                    change();
                  }}
                >
                  {text('menus.add')}
                </Button>
              )}
            </Space>
          )}
        </Form.List>
      </FormSection>
      {save.isError && <Refusal error={save.error} />}
      {canManage && (
        <SaveBar
          dirty={dirty}
          busy={save.isPending}
          onSave={() => form.submit()}
          onDiscard={() => {
            form.setFieldsValue(saved);
            setDirty(false);
            save.reset();
          }}
        />
      )}
    </Form>
  );
}
