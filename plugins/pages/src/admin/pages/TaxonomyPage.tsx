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

import {
  DataList,
  EmptyState,
  FormSection,
  PageHeader,
  Refusal,
  SaveBar,
  useAdminClient,
  useCan,
  useConfirm,
  useText,
} from '@bieberkit/admin-antd';
import { AdminApiError } from '@bieberkit/admin-core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Alert, Button, Form, Input, Modal, Pagination, Skeleton } from 'antd';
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
  onDirty,
  onBusy,
  onReload,
  onCancel,
  busy,
}: {
  readonly row?: Term | undefined;
  readonly api: string;
  readonly onDone: () => void;
  readonly onDirty: (dirty: boolean) => void;
  readonly onBusy: (busy: boolean) => void;
  readonly onReload: () => void;
  readonly onCancel: () => void;
  readonly busy: boolean;
}): JSX.Element {
  const client = useAdminClient();
  const text = useText();
  const canAssign = useCan('pages.read');
  const [form] = Form.useForm<Fields>();
  const [dirty, setDirty] = useState(false);
  const initial = {
    name: row?.name ?? '',
    slug: row?.slug ?? '',
    publications: row?.publications.map(({ id }) => id) ?? [],
  };
  const change = (next: boolean) => {
    setDirty(next);
    onDirty(next);
  };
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
    onMutate: () => onBusy(true),
    onSettled: () => onBusy(false),
    onSuccess: () => {
      change(false);
      onDone();
    },
  });
  const conflict = save.error instanceof AdminApiError && save.error.status === 412;
  return (
    <Form<Fields>
      form={form}
      layout="vertical"
      initialValues={initial}
      disabled={save.isPending || busy}
      onValuesChange={() => change(true)}
      onFinish={(fields) => {
        if (!save.isPending) save.mutate(fields);
      }}
    >
      {save.isError && <Refusal error={save.error} />}
      {conflict && (
        <Alert
          type="warning"
          showIcon
          title={text('pages.organization.conflict')}
          action={
            <Button disabled={busy} onClick={onReload}>
              {text('pages.organization.reload')}
            </Button>
          }
        />
      )}
      <FormSection title={text('pages.organization.identity')} description={text('pages.organization.identityHelp')}>
        <Form.Item name="name" label={text('pages.taxonomyName')} rules={[{ required: true, whitespace: true }]}>
          <Input maxLength={120} autoFocus />
        </Form.Item>
        <Form.Item
          name="slug"
          label={text('pages.slug')}
          extra={text('pages.organization.slugHelp')}
          rules={[
            { required: true, pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, message: text('pages.organization.identityHelp') },
          ]}
        >
          <Input maxLength={80} />
        </Form.Item>
      </FormSection>
      {canAssign && (
        <FormSection
          title={text('pages.organization.assignments')}
          description={text('pages.organization.assignmentsHelp')}
        >
          <Form.Item name="publications" label={text('pages.organization.publications')}>
            <PublicationPicker initial={row?.publications ?? []} />
          </Form.Item>
        </FormSection>
      )}
      <SaveBar
        dirty={dirty}
        busy={save.isPending || busy}
        onSave={() => form.submit()}
        onDiscard={() => {
          form.setFieldsValue(initial);
          change(false);
          save.reset();
        }}
      />
      <Button style={{ marginTop: 16 }} disabled={save.isPending || busy} onClick={onCancel}>
        {text('pages.organization.cancel')}
      </Button>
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
    const confirm = useConfirm();
    const { message } = App.useApp();
    const canManage = useCan(module + '.manage');
    const canRead = useCan('pages.read');
    const [page, setPage] = useState(1);
    const [editing, setEditing] = useState<string>();
    const [dirty, setDirty] = useState(false);
    const [busy, setBusy] = useState(false);
    const [revision, setRevision] = useState(0);
    const list = useQuery({
      queryKey: [...queryKey, page],
      queryFn: async () => readTerms(await client.request('GET', api + '?page=' + String(page))),
    });
    const detail = useQuery({
      queryKey: [...queryKey, 'term', editing],
      queryFn: async () => readTerm(await client.request('GET', api + '/' + String(editing))),
      enabled: editing !== undefined && editing !== 'new',
    });
    const close = () => {
      if (busy || (dirty && !window.confirm(text('pages.organization.leave')))) return;
      setEditing(undefined);
      setDirty(false);
    };
    const saved = () => {
      setEditing(undefined);
      setDirty(false);
      void message.success(text('pages.organization.saved'));
      void cache.invalidateQueries({ queryKey });
    };
    const remove = useMutation({
      mutationFn: ({ id, version }: Term) =>
        client.request('DELETE', api + '/' + id, { headers: { 'if-match': String(version) } }),
      onSuccess: async () => {
        void message.success(text('pages.organization.removed'));
        if ((list.data?.data.length ?? 0) === 1 && page > 1) setPage(page - 1);
        await cache.invalidateQueries({ queryKey });
      },
    });
    const create = (
      <Button
        type="primary"
        onClick={() => {
          setDirty(false);
          setEditing('new');
        }}
      >
        {text('pages.organization.new', { name: text(module + '.term') })}
      </Button>
    );
    return (
      <>
        <PageHeader
          title={text(module + '.title')}
          description={text('pages.organization.description')}
          {...(canManage ? { actions: create } : {})}
        />
        {remove.isError && <Refusal error={remove.error} />}
        <DataList<Term>
          label={text(module + '.title')}
          rows={list.data?.data ?? []}
          rowKey={(row) => row.id}
          rowLabel={(row) => row.name}
          loading={list.isPending}
          {...(list.error ? { error: list.error } : {})}
          onRetry={() => void list.refetch()}
          empty={
            <EmptyState
              title={text('pages.organization.empty', { name: text(module + '.title') })}
              text={text('pages.organization.emptyHelp')}
            />
          }
          columns={[
            {
              key: 'name',
              title: text('pages.taxonomyName'),
              render: (row) =>
                canManage || canRead ? (
                  <Button type="link" onClick={() => setEditing(row.id)}>
                    {row.name}
                  </Button>
                ) : (
                  row.name
                ),
            },
            { key: 'slug', title: text('pages.slug'), render: (row) => row.slug },
          ]}
          rowActions={(row) => [
            ...(canManage || canRead
              ? [
                  {
                    key: 'open',
                    label: text(canManage ? 'pages.edit' : 'pages.organization.view'),
                    onSelect: () => setEditing(row.id),
                  },
                ]
              : []),
            ...(canManage
              ? [
                  {
                    key: 'delete',
                    label: text('pages.organization.delete'),
                    danger: true,
                    onSelect: () => {
                      if (remove.isPending) return;
                      void confirm({
                        title: text('pages.organization.confirm', { name: row.name }),
                        text: text('pages.organization.deleteHelp'),
                        confirm: text('pages.organization.delete'),
                        danger: true,
                      }).then((yes) => {
                        if (yes) remove.mutate(row);
                        return undefined;
                      });
                    },
                  },
                ]
              : []),
          ]}
        />
        <Pagination
          style={{ marginTop: 16 }}
          current={page}
          pageSize={50}
          total={list.data?.total ?? 0}
          showSizeChanger={false}
          hideOnSinglePage
          onChange={setPage}
        />
        <Modal
          open={editing !== undefined}
          title={
            editing === 'new'
              ? text('pages.organization.new', { name: text(module + '.term') })
              : (detail.data?.name ?? text(module + '.term'))
          }
          onCancel={close}
          footer={null}
          destroyOnHidden
          mask={{ closable: !busy }}
          keyboard={!busy}
          closable={!busy}
          width={760}
        >
          {detail.isError && editing !== 'new' && (
            <>
              <Refusal error={detail.error} />
              <Button onClick={() => void detail.refetch()}>{text('pages.organization.retry')}</Button>
            </>
          )}
          {editing !== 'new' && detail.isPending && <Skeleton active />}
          {editing === 'new' ? (
            <TermForm
              key="new"
              api={api}
              onDone={saved}
              onDirty={setDirty}
              onBusy={setBusy}
              busy={busy}
              onCancel={close}
              onReload={close}
            />
          ) : (
            detail.data !== undefined &&
            (canManage ? (
              <TermForm
                key={detail.data.id + String(revision)}
                row={detail.data}
                api={api}
                onDone={saved}
                onDirty={setDirty}
                onBusy={setBusy}
                busy={busy}
                onCancel={close}
                onReload={() => {
                  if (busy) return;
                  if (dirty && !window.confirm(text('pages.organization.leave'))) return;
                  setBusy(true);
                  void detail
                    .refetch()
                    .then((result) => {
                      if (result.isSuccess && result.data !== undefined) {
                        setDirty(false);
                        setRevision((current) => current + 1);
                      }
                      return undefined;
                    })
                    .finally(() => setBusy(false));
                }}
              />
            ) : detail.data.publications.length > 0 ? (
              <ul className="bk-plain-list">
                {detail.data.publications.map((row) => (
                  <li key={row.id}>{row.title ?? text('pages.untitled')}</li>
                ))}
              </ul>
            ) : (
              <EmptyState title={text('pages.organization.missing')} />
            ))
          )}
        </Modal>
      </>
    );
  };
}
