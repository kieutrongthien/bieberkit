/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/components/DraftForm.tsx
 * @description Edits, previews and publishes a localized draft.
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
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Form, Input, Skeleton, Space } from 'antd';
import { lazy, Suspense, useState } from 'react';
import type { JSX } from 'react';
import { articleCommentsKey, draftsApi, publicationsKey } from '../lib/publications.ts';
import type { Draft } from '../lib/publications.ts';
import { PublicComments } from './PublicComments.tsx';

const Editor = lazy(async () => ({
  default: (await import('@bieberkit/admin-antd/content-editor')).ContentEditor,
}));

const EMPTY = { version: 1, blocks: [] };

interface Fields {
  readonly title: string;
  readonly slug?: string;
  readonly excerpt?: string;
}

export function DraftForm({
  id,
  locale,
  initial,
  article,
}: {
  readonly id: string;
  readonly locale: string;
  readonly initial: Draft | null;
  readonly article: boolean;
}): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const cache = useQueryClient();
  const canSave = useCan('pages.manage');
  const canPublish = useCan('pages.publish');
  const api = draftsApi(client, id, locale);
  const [form] = Form.useForm<Fields>();
  const [saved, setSaved] = useState(initial);
  const [document, setDocument] = useState<unknown>(initial?.document ?? EMPTY);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [message, setMessage] = useState<string>();
  const reset = (draft: Draft | null) => {
    form.setFieldsValue({
      title: draft?.title ?? '',
      slug: draft?.slug ?? '',
      excerpt: draft?.excerpt ?? '',
    });
    setDocument(draft?.document ?? EMPTY);
    setDirty(false);
    setPreview(undefined);
  };
  const save = useMutation({
    mutationFn: (fields: Fields) =>
      api.save({
        title: fields.title,
        document,
        ...(fields.slug?.trim() ? { slug: fields.slug } : {}),
        ...(fields.excerpt?.trim() ? { excerpt: fields.excerpt } : {}),
      }),
    onSuccess: async (draft) => {
      if (draft === undefined) return;
      setSaved(draft);
      reset(draft);
      setMessage(text('pages.saved'));
      await cache.invalidateQueries({ queryKey: publicationsKey });
    },
  });
  const publish = useMutation({
    mutationFn: () => api.publish(),
    onSuccess: async () => {
      setMessage(text('pages.published'));
      if (article) await cache.invalidateQueries({ queryKey: articleCommentsKey(id, locale) });
    },
  });
  const openPreview = useMutation({
    mutationFn: () => api.preview(),
    onSuccess: setPreview,
  });
  const pending = save.isPending || publish.isPending || openPreview.isPending;
  const error = save.error ?? publish.error ?? openPreview.error;
  const changed = () => {
    setDirty(true);
    setMessage(undefined);
    setPreview(undefined);
  };
  return (
    <Space orientation="vertical" style={{ width: '100%' }}>
      {error && <Alert title={error.message} type="error" showIcon />}
      <Form<Fields>
        layout="vertical"
        form={form}
        initialValues={initial ?? { title: '' }}
        disabled={pending || !canSave}
        onValuesChange={changed}
        onFinish={(fields) => save.mutate(fields)}
      >
        <Form.Item name="title" label={text('pages.name')} rules={[{ required: true }]}>
          <Input maxLength={240} />
        </Form.Item>
        <Form.Item name="slug" label={text('pages.slug')}>
          <Input maxLength={120} />
        </Form.Item>
        <Form.Item name="excerpt" label={text('pages.excerpt')}>
          <Input.TextArea maxLength={1000} rows={2} />
        </Form.Item>
        <Suspense fallback={<Skeleton active />}>
          <Editor
            value={document}
            label={text('pages.content')}
            id="site-publication-content"
            onChange={
              canSave && !pending
                ? (value) => {
                    setDocument(value);
                    changed();
                  }
                : undefined
            }
          />
        </Suspense>
        {canSave && (
          <Space>
            <Button type="primary" htmlType="submit" loading={save.isPending}>
              {text('pages.save')}
            </Button>
            <Button disabled={!dirty} onClick={() => reset(saved)}>
              {text('pages.discard')}
            </Button>
          </Space>
        )}
      </Form>
      <Space wrap>
        {canPublish && (
          <Button disabled={dirty || pending || saved === null} onClick={() => publish.mutate()}>
            {text('pages.publish')}
          </Button>
        )}
        <Button disabled={dirty || pending || saved === null} onClick={() => openPreview.mutate()}>
          {text('pages.preview')}
        </Button>
        {preview !== undefined && (
          <a href={preview} target="_blank" rel="noreferrer">
            {text('pages.openPreview')}
          </a>
        )}
      </Space>
      {message !== undefined && <p role="status">{message}</p>}
      {article && canPublish && <PublicComments id={id} locale={locale} />}
    </Space>
  );
}
