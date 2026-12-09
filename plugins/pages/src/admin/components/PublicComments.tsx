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

import { EmptyState, FormSection, Refusal, SaveBar, useAdminClient, useConfirm, useText } from '@bieberkit/admin-antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Form, Input, Skeleton } from 'antd';
import { useState } from 'react';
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
  const confirm = useConfirm();
  const { message } = App.useApp();
  const [form] = Form.useForm<Fields>();
  const [dirty, setDirty] = useState(false);
  const api = articleCommentsApi(client, id, locale);
  const queryKey = articleCommentsKey(id, locale);
  const list = useQuery({ queryKey, queryFn: api.get });
  const refresh = () => cache.invalidateQueries({ queryKey });
  const save = useMutation({
    mutationFn: api.save,
    onSuccess: async () => {
      form.resetFields();
      setDirty(false);
      void message.success(text('pages.organization.commentSaved'));
      await refresh();
    },
  });
  const remove = useMutation({
    mutationFn: api.remove,
    onSuccess: async () => {
      void message.success(text('pages.organization.commentRemoved'));
      await refresh();
    },
  });
  const busy = save.isPending || remove.isPending;
  const error = list.error ?? save.error ?? remove.error;
  return (
    <div className="bk-sheet bk-form-sheet">
      <FormSection title={text('pages.comments')} description={text('pages.organization.commentsHelp')}>
        {error && <Refusal error={error} />}
        {list.isError && <Button onClick={() => void list.refetch()}>{text('pages.organization.retry')}</Button>}
        {list.isPending && <Skeleton active />}
        {list.data === null && <p>{text('pages.commentsAfterPublish')}</p>}
        {list.data != null && (
          <>
            {list.data.length === 0 ? (
              <EmptyState title={text('pages.organization.commentsEmpty')} />
            ) : (
              <ul className="bk-plain-list">
                {list.data.map((comment) => (
                  <li key={comment.id}>
                    <strong>{comment.name || text('pages.organization.anonymous')}</strong>
                    <p className="bk-feed-text">{comment.body}</p>
                    <Button
                      danger
                      disabled={busy}
                      onClick={() => {
                        void confirm({
                          title: text('pages.organization.commentConfirm', { name: comment.body.slice(0, 80) }),
                          confirm: text('pages.commentRemove'),
                          danger: true,
                        }).then((yes) => {
                          if (yes) remove.mutate(comment.id);
                          return undefined;
                        });
                      }}
                    >
                      {text('pages.commentRemove')}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <Form<Fields>
              form={form}
              component="div"
              layout="vertical"
              disabled={busy}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 's') {
                  event.preventDefault();
                  event.stopPropagation();
                }
              }}
              onValuesChange={() => setDirty(true)}
              onFinish={(values) => {
                if (!busy) save.mutate(values);
              }}
            >
              <Form.Item name="name" label={text('pages.commentName')}>
                <Input maxLength={80} />
              </Form.Item>
              <Form.Item name="body" label={text('pages.commentBody')} rules={[{ required: true, whitespace: true }]}>
                <Input.TextArea maxLength={2000} rows={3} showCount />
              </Form.Item>
              <SaveBar
                dirty={dirty}
                busy={busy}
                saveLabel={text('pages.commentAdd')}
                shortcut={false}
                onSave={() => form.submit()}
                onDiscard={() => {
                  form.resetFields();
                  setDirty(false);
                }}
              />
            </Form>
          </>
        )}
      </FormSection>
    </div>
  );
}
