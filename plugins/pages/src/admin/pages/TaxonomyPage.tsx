/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/pages/TaxonomyPage.tsx
 * @description Manages taxonomy records and their publication assignments.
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
import { Alert, Button, Form, Input, Modal, Popconfirm, Skeleton, Space, Table } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { PublicationPicker } from '../components/PublicationPicker.tsx';
import { readTerm, readTerms } from '../lib/taxonomy.ts';
import type { Term } from '../lib/taxonomy.ts';

interface Fields {
  readonly name: string;
  readonly slug: string;
  readonly publications?: string[];
}

function TermForm({
  row,
  api,
  onDone,
}: {
  readonly row?: Term | undefined;
  readonly api: string;
  readonly onDone: () => void;
}): JSX.Element {
  const client = useAdminClient();
  const text = useText();
  const canAssign = useCan('pages.read');
  const save = useMutation({
    mutationFn: ({ name, slug, publications }: Fields) => {
      const body = {
        name,
        slug,
        ...(canAssign ? { publications: (publications ?? []).map((publicationId) => ({ publicationId })) } : {}),
      };
      return row === undefined
        ? client.request('POST', api, { body })
        : client.request('PATCH', api + '/' + row.id, { body, headers: { 'if-match': String(row.version) } });
    },
    onSuccess: onDone,
  });
  return (
    <Form<Fields>
      layout="vertical"
      initialValues={{ name: row?.name, slug: row?.slug, publications: row?.publications.map(({ id }) => id) ?? [] }}
      onFinish={(fields) => save.mutate(fields)}
    >
      {save.error && <Alert type="error" title={save.error.message} showIcon />}
      <Form.Item name="name" label={text('pages.taxonomyName')} rules={[{ required: true, whitespace: true }]}>
        <Input maxLength={120} />
      </Form.Item>
      <Form.Item
        name="slug"
        label={text('pages.slug')}
        rules={[{ required: true, pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ }]}
      >
        <Input maxLength={80} />
      </Form.Item>
      {canAssign && (
        <Form.Item name="publications" label={text('pages.title')}>
          <PublicationPicker initial={row?.publications ?? []} />
        </Form.Item>
      )}
      <Space>
        <Button htmlType="submit" type="primary" loading={save.isPending}>
          {text('form.save')}
        </Button>
        <Button disabled={save.isPending} onClick={onDone}>
          {text('common.cancel')}
        </Button>
      </Space>
    </Form>
  );
}

export function taxonomyPage(module: 'categories' | 'tags'): () => JSX.Element {
  const api = '/api/v1/' + module + '/' + module;
  const queryKey = ['site-taxonomy', module];
  return function TaxonomyPage(): JSX.Element {
    const client = useAdminClient();
    const text = useText();
    const cache = useQueryClient();
    const canManage = useCan(module + '.manage');
    const canReadPublications = useCan('pages.read');
    const [page, setPage] = useState(1);
    const [editing, setEditing] = useState<string>();
    const list = useQuery({
      queryKey: [...queryKey, page],
      queryFn: async () => readTerms(await client.request('GET', api + '?page=' + String(page))),
    });
    const detail = useQuery({
      queryKey: [...queryKey, 'term', editing],
      queryFn: async () => readTerm(await client.request('GET', api + '/' + String(editing))),
      enabled: editing !== undefined && editing !== 'new',
    });
    const remove = useMutation({
      mutationFn: ({ id, version }: Term) =>
        client.request('DELETE', api + '/' + id, { headers: { 'if-match': String(version) } }),
      onSuccess: async () => {
        if ((list.data?.data.length ?? 0) === 1 && page > 1) setPage(page - 1);
        await cache.invalidateQueries({ queryKey });
      },
    });
    const close = () => setEditing(undefined);
    const saved = () => {
      close();
      void cache.invalidateQueries({ queryKey });
    };
    const error = list.error ?? remove.error;
    return (
      <Space orientation="vertical" style={{ width: '100%' }}>
        {error && <Alert type="error" title={error.message} showIcon />}
        {canManage && (
          <Button type="primary" onClick={() => setEditing('new')}>
            {text('form.new', { name: text(module + '.term') })}
          </Button>
        )}
        <Table<Term>
          rowKey="id"
          loading={list.isPending}
          dataSource={list.data?.data ?? []}
          pagination={{
            current: page,
            pageSize: 50,
            total: list.data?.total ?? 0,
            showSizeChanger: false,
            onChange: setPage,
          }}
          columns={[
            { dataIndex: 'name', title: text('pages.taxonomyName') },
            { dataIndex: 'slug', title: text('pages.slug') },
            {
              key: 'actions',
              render: (_: unknown, row) => (
                <Space>
                  {(canManage || canReadPublications) && (
                    <Button onClick={() => setEditing(row.id)}>
                      {text(canManage ? 'pages.edit' : 'pages.taxonomyView')}
                    </Button>
                  )}
                  {canManage && (
                    <Popconfirm
                      title={text('list.confirmDeleteNamed', { name: row.name })}
                      onConfirm={() => remove.mutateAsync(row)}
                    >
                      <Button danger loading={remove.isPending}>
                        {text('common.delete')}
                      </Button>
                    </Popconfirm>
                  )}
                </Space>
              ),
            },
          ]}
        />
        <Modal
          open={editing !== undefined}
          title={
            editing === 'new'
              ? text('form.new', { name: text(module + '.term') })
              : (detail.data?.name ?? text(module + '.term'))
          }
          onCancel={close}
          footer={null}
          destroyOnHidden
        >
          {detail.error && editing !== 'new' && <Alert type="error" title={detail.error.message} showIcon />}
          {editing === 'new' && <TermForm key="new" api={api} onDone={saved} />}
          {editing !== undefined && editing !== 'new' && detail.isPending && <Skeleton active />}
          {detail.data !== undefined &&
            editing !== 'new' &&
            (canManage ? (
              <TermForm key={detail.data.id} row={detail.data} api={api} onDone={saved} />
            ) : detail.data.publications.length > 0 ? (
              <ul>
                {detail.data.publications.map((publication) => (
                  <li key={publication.id}>{publication.title ?? text('pages.untitled')}</li>
                ))}
              </ul>
            ) : (
              <p>{text('pages.taxonomyEmpty')}</p>
            ))}
        </Modal>
      </Space>
    );
  };
}
