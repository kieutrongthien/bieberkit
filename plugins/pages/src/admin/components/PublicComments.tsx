/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/components/PublicComments.tsx
 * @description Adds and removes explicitly public article comments.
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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Form, Input, Popconfirm, Skeleton, Space, Typography } from 'antd';
import type { JSX } from 'react';
import { articleCommentsApi, articleCommentsKey } from '../lib/publications.ts';

interface Fields {
  readonly name?: string;
  readonly body: string;
}

export function PublicComments({ id, locale }: { readonly id: string; readonly locale: string }): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const cache = useQueryClient();
  const [form] = Form.useForm<Fields>();
  const api = articleCommentsApi(client, id, locale);
  const queryKey = articleCommentsKey(id, locale);
  const list = useQuery({ queryKey, queryFn: api.get });
  const refresh = () => cache.invalidateQueries({ queryKey });
  const save = useMutation({
    mutationFn: api.save,
    onSuccess: async () => {
      form.resetFields();
      await refresh();
    },
  });
  const remove = useMutation({ mutationFn: api.remove, onSuccess: refresh });
  const error = list.error ?? save.error ?? remove.error;
  const busy = save.isPending || remove.isPending;
  return (
    <section>
      <Typography.Title level={2}>{text('pages.comments')}</Typography.Title>
      {error && <Alert type="error" title={error.message} showIcon />}
      {list.isPending && <Skeleton active />}
      {list.data === null && <p>{text('pages.commentsAfterPublish')}</p>}
      {list.data != null && (
        <>
          <Form<Fields> layout="vertical" form={form} disabled={busy} onFinish={(values) => save.mutate(values)}>
            <Form.Item name="name" label={text('pages.commentName')}>
              <Input maxLength={80} />
            </Form.Item>
            <Form.Item name="body" label={text('pages.commentBody')} rules={[{ required: true }]}>
              <Input.TextArea maxLength={2000} rows={2} />
            </Form.Item>
            <Button htmlType="submit" loading={save.isPending}>
              {text('pages.commentAdd')}
            </Button>
          </Form>
          {list.data.length > 0 && (
            <ul>
              {list.data.map((comment) => (
                <li key={comment.id}>
                  <Space>
                    {comment.name !== undefined && <strong>{comment.name}</strong>}
                    <span>{comment.body}</span>
                    <Popconfirm
                      title={text('pages.commentConfirm')}
                      disabled={busy}
                      onConfirm={() => remove.mutate(comment.id)}
                    >
                      <Button danger disabled={busy}>
                        {text('pages.commentRemove')}
                      </Button>
                    </Popconfirm>
                  </Space>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
