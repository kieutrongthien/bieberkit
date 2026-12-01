/**
 * BieberKit
 *
 * @file        plugins/redirects/src/admin/pages/RedirectsPage.tsx
 * @description Declares the redirects plugin and its consent endpoints.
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

import { useAdminClient, useCan, useText } from '@bieberkit/admin-antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Form, Input, Popconfirm, Select, Space, Table } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';

const API = '/api/v1/redirects/rules';
const KEY = ['site-redirects'] as const;
const statuses = [301, 302, 307, 308, 410] as const;

interface Draft {
  readonly status: number;
  readonly source: string;
  readonly target?: string;
}

function readList(input: unknown): { data: Draft[]; total: number } {
  if (typeof input !== 'object' || input === null || !('data' in input) || !Array.isArray(input.data)) {
    return { data: [], total: 0 };
  }
  const data = input.data.flatMap((candidate: unknown) => {
    if (
      typeof candidate !== 'object' ||
      candidate === null ||
      !('source' in candidate) ||
      typeof candidate.source !== 'string' ||
      !('status' in candidate) ||
      typeof candidate.status !== 'number'
    )
      return [];
    const { source, status } = candidate;
    const target = 'target' in candidate && typeof candidate.target === 'string' ? candidate.target : undefined;
    return [target === undefined ? { source, status } : { source, status, target }];
  });
  return { data, total: 'total' in input && typeof input.total === 'number' ? input.total : data.length };
}

export default function RedirectsPage(): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const canManage = useCan('redirects.manage');
  const cache = useQueryClient();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(false);
  const [form] = Form.useForm<Draft>();
  const status: number | undefined = Form.useWatch('status', form);
  const list = useQuery({
    queryKey: [...KEY, page],
    queryFn: async () => readList(await client.request('GET', API + '?page=' + String(page))),
  });
  const clear = () => {
    form.resetFields();
    setEditing(false);
  };
  const save = useMutation({
    mutationFn: (draft: Draft) =>
      client.request('PUT', API, {
        body: draft.status === 410 ? { source: draft.source, status: draft.status } : draft,
      }),
    onSuccess: async () => {
      clear();
      await cache.invalidateQueries({ queryKey: KEY });
    },
  });
  const remove = useMutation({
    mutationFn: (source: string) => client.request('DELETE', API + '?' + new URLSearchParams({ source })),
    onSuccess: async (_response, source) => {
      if (form.getFieldValue('source') === source) clear();
      if ((list.data?.data.length ?? 0) === 1 && page > 1) setPage(page - 1);
      await cache.invalidateQueries({ queryKey: KEY });
    },
  });
  const error = save.error ?? remove.error ?? list.error;
  const pending = save.isPending || remove.isPending;
  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      {error && (
        <Alert
          type="error"
          showIcon
          title={error.message}
          action={
            list.isError && (
              <Button type="link" onClick={() => void list.refetch()}>
                {text('redirects.retry')}
              </Button>
            )
          }
        />
      )}
      {canManage && (
        <Form<Draft>
          form={form}
          layout="vertical"
          initialValues={{ status: 301 }}
          disabled={pending}
          onFinish={(draft) => save.mutate(draft)}
        >
          <Form.Item name="source" label={text('redirects.source')} rules={[{ required: true }]}>
            <Input readOnly={editing} maxLength={2048} />
          </Form.Item>
          <Form.Item name="status" label={text('redirects.status')} rules={[{ required: true }]}>
            <Select
              virtual={false}
              options={statuses.map((value) => ({ value, label: text('redirects.' + String(value)) }))}
            />
          </Form.Item>
          {status !== 410 && (
            <Form.Item
              name="target"
              label={text('redirects.target')}
              rules={[{ required: true, message: text('redirects.targetRequired') }]}
            >
              <Input maxLength={2048} />
            </Form.Item>
          )}
          <Space>
            <Button type="primary" htmlType="submit" loading={save.isPending}>
              {text('redirects.save')}
            </Button>
            <Button onClick={clear}>{text('redirects.clear')}</Button>
          </Space>
        </Form>
      )}
      <Table<Draft>
        rowKey="source"
        loading={list.isPending}
        dataSource={list.data?.data ?? []}
        locale={{ emptyText: text('redirects.empty') }}
        pagination={{
          current: page,
          total: list.data?.total ?? 0,
          pageSize: 50,
          showSizeChanger: false,
          onChange: setPage,
        }}
        columns={[
          { key: 'source', dataIndex: 'source', title: text('redirects.source') },
          { key: 'target', dataIndex: 'target', title: text('redirects.target') },
          {
            key: 'status',
            title: text('redirects.status'),
            render: (_: unknown, rule) => text('redirects.' + String(rule.status)),
          },
          ...(canManage
            ? [
                {
                  key: 'actions',
                  title: text('redirects.actions'),
                  render: (_: unknown, rule: Draft) => (
                    <Space>
                      <Button
                        disabled={pending}
                        onClick={() => {
                          form.setFieldsValue({ ...rule, target: rule.target ?? '' });
                          setEditing(true);
                        }}
                      >
                        {text('redirects.edit')}
                      </Button>
                      <Popconfirm
                        disabled={pending}
                        title={text('redirects.confirm')}
                        onConfirm={() => remove.mutate(rule.source)}
                      >
                        <Button danger disabled={pending}>
                          {text('redirects.remove')}
                        </Button>
                      </Popconfirm>
                    </Space>
                  ),
                },
              ]
            : []),
        ]}
      />
    </Space>
  );
}
