/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/pages/PublicationsPage.tsx
 * @description Lists editorial records and opens a locale-specific draft.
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

import { useAdminClient, useCan, useLanguage, useText } from '@bieberkit/admin-antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Form, Input, Skeleton, Space, Table } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { DraftForm } from '../components/DraftForm.tsx';
import { draftsApi, listPublications, newPublication, publicationsKey } from '../lib/publications.ts';
import type { Kind, Summary } from '../lib/publications.ts';

export default function PublicationsPage(): JSX.Element {
  const client = useAdminClient();
  const cache = useQueryClient();
  const text = useText();
  const { locale: language } = useLanguage();
  const canManage = useCan('pages.manage');
  const [page, setPage] = useState(1);
  const [selected, select] = useState<Summary>();
  const id = selected?.id;
  const [locale, setLocale] = useState<string>(language);
  const list = useQuery({
    queryKey: [...publicationsKey, page],
    queryFn: () => listPublications(client, page),
  });
  const create = useMutation({
    mutationFn: (kind: Kind) => newPublication(client, kind),
    onSuccess: async (created, kind) => {
      if (created !== undefined) select({ id: created, kind });
      await cache.invalidateQueries({ queryKey: publicationsKey });
    },
  });
  const draft = useQuery({
    queryKey: [...publicationsKey, 'draft', id, locale],
    queryFn: () => (id === undefined ? Promise.resolve(null) : draftsApi(client, id, locale).get()),
    enabled: id !== undefined,
  });
  const error = create.error ?? draft.error ?? list.error;
  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      {error && (
        <Alert
          title={error.message}
          type="error"
          showIcon
          action={
            <Button
              type="link"
              onClick={() => {
                if (list.isError) void list.refetch();
                if (draft.isError) void draft.refetch();
                create.reset();
              }}
            >
              {text('pages.retry')}
            </Button>
          }
        />
      )}
      {canManage && (
        <Space>
          <Button loading={create.isPending} onClick={() => create.mutate('page')}>
            {text('pages.createPage')}
          </Button>
          <Button loading={create.isPending} onClick={() => create.mutate('article')}>
            {text('pages.createArticle')}
          </Button>
        </Space>
      )}
      <Table<Summary>
        rowKey="id"
        loading={list.isPending}
        dataSource={list.data?.data ?? []}
        locale={{ emptyText: text('pages.empty') }}
        pagination={{
          current: page,
          total: list.data?.total ?? 0,
          pageSize: 50,
          showSizeChanger: false,
          onChange: setPage,
        }}
        columns={[
          { key: 'title', title: text('pages.name'), render: (_: unknown, row) => row.title ?? text('pages.untitled') },
          { key: 'kind', title: text('pages.content'), render: (_: unknown, row) => text('pages.' + row.kind) },
          {
            key: 'edit',
            render: (_: unknown, row) => <Button onClick={() => select(row)}>{text('pages.edit')}</Button>,
          },
        ]}
      />
      {id === undefined ? (
        <p>{text('pages.choose')}</p>
      ) : (
        <>
          <Form<{ locale: string }>
            layout="inline"
            initialValues={{ locale }}
            onFinish={(value) => {
              if (value.locale.trim() !== '') setLocale(value.locale.trim());
            }}
          >
            <Form.Item name="locale" label={text('pages.locale')} rules={[{ required: true }]}>
              <Input maxLength={32} />
            </Form.Item>
            <Button htmlType="submit">{text('pages.load')}</Button>
          </Form>
          {draft.isPending ? (
            <Skeleton active />
          ) : (
            draft.data !== undefined && (
              <DraftForm
                key={id + '/' + locale}
                id={id}
                locale={locale}
                initial={draft.data}
                article={selected?.kind === 'article'}
              />
            )
          )}
        </>
      )}
    </Space>
  );
}
