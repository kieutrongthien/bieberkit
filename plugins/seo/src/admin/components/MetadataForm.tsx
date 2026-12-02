/**
 * BieberKit
 *
 * @file        plugins/seo/src/admin/components/MetadataForm.tsx
 * @description Edits the search fields used on a published page.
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
import { Alert, Button, Form, Input, Select, Space } from 'antd';
import type { JSX } from 'react';
import { readMetadata } from '../lib/metadata.ts';
import type { MetadataInput } from '../lib/metadata.ts';

interface Props {
  readonly url: string;
  readonly initial: MetadataInput;
  readonly canManage: boolean;
}

export function MetadataForm({ url, initial, canManage }: Props): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const query = useQueryClient();
  const [form] = Form.useForm<MetadataInput>();
  const save = useMutation({
    mutationFn: async ({ robots, ...fields }: MetadataInput) =>
      readMetadata(await client.request('PUT', url, { body: robots === '' ? fields : { ...fields, robots } })),
    onSuccess: (metadata) => {
      form.setFieldsValue(metadata);
      query.setQueryData([url], metadata);
    },
  });
  return (
    <Form<MetadataInput>
      form={form}
      layout="vertical"
      initialValues={initial}
      disabled={!canManage || save.isPending}
      onFinish={(value) => {
        if (canManage) save.mutate(value);
      }}
      onValuesChange={() => save.reset()}
    >
      <Form.Item name="title" label={text('seo.metaTitle')}>
        <Input maxLength={240} />
      </Form.Item>
      <Form.Item name="description" label={text('seo.description')}>
        <Input.TextArea maxLength={1000} />
      </Form.Item>
      <Form.Item name="canonical" label={text('seo.canonical')}>
        <Input maxLength={2048} />
      </Form.Item>
      <Form.Item name="image" label={text('seo.image')}>
        <Input maxLength={2048} />
      </Form.Item>
      <Form.Item name="robots" label={text('seo.robots')}>
        <Select
          virtual={false}
          options={[
            { value: '', label: text('seo.automatic') },
            { value: 'index', label: text('seo.index') },
            { value: 'noindex', label: text('seo.noindex') },
          ]}
        />
      </Form.Item>
      <Space orientation="vertical" size="middle">
        {save.isError && <Alert type="error" showIcon title={save.error.message} />}
        {save.isSuccess && <Alert type="success" showIcon title={text('seo.saved')} />}
        {canManage && (
          <Button type="primary" htmlType="submit" loading={save.isPending}>
            {text('seo.save')}
          </Button>
        )}
      </Space>
    </Form>
  );
}
