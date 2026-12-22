/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/components/PublicationList.tsx
 * @description Lists and creates publications with language-aware search.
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
  AdminLink,
  DataList,
  EmptyState,
  FilterBar,
  PageHeader,
  Pager,
  Refusal,
  StatusBadge,
  When,
  useAdminClient,
  useAdminNavigate,
  useCan,
  useLanguage,
  useText,
} from '@bieberkit/admin-antd';
import { languageName } from '@bieberkit/admin-core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Form, Input, Modal, Select } from 'antd';
import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import { draftsApi, emptyDocument, listPublications, newPublication, publicationsKey } from '../lib/publications.ts';
import type { Kind, Locales, Status, Summary } from '../lib/publications.ts';

const path = '/publications';
const tones = { missing: 'neutral', draft: 'info', published: 'success', changed: 'warning' } as const;
const pageSize = 50;

export function PublicationList(props: {
  readonly search: Readonly<Record<string, string>>;
  readonly locale: string;
  readonly locales: Locales;
}): JSX.Element {
  const { search, locale, locales } = props;
  const { locale: adminLocale } = useLanguage();
  const [creating, setCreating] = useState(false);
  const t = useText();
  const client = useAdminClient();
  const navigate = useAdminNavigate();
  const canCreate = useCan('pages.manage');
  const q = search['q'] ?? '';
  const rawKind = search['kind'];
  const kind = rawKind === 'page' || rawKind === 'article' ? rawKind : undefined;
  const rawPage = Number(search['page']);
  const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 1_000_000 ? rawPage : 1;
  const list = useQuery({
    queryKey: [...publicationsKey, 'list', locale, q, kind, page],
    queryFn: () => listPublications(client, page, { locale, q, ...(kind === undefined ? {} : { kind }) }),
  });
  const rows = list.data?.data ?? [];
  const total = list.data?.total;
  const current = useRef(search);
  useEffect(() => {
    current.current = search;
  }, [search]);
  // FilterBar clears all controls in one event. Each edit uses the preceding edit as its starting point.
  const update = (key: string, value: string | undefined): void => {
    const next = { ...current.current };
    if (key !== 'page') delete next['page'];
    if (value === undefined || value === '') delete next[key];
    else next[key] = value;
    current.current = next;
    navigate(path, { search: next, replace: key !== 'page' });
  };
  const publicationSearch = (id: string): Record<string, string> => ({
    ...search,
    publication: id,
    locale,
    ...(search['locale'] === undefined ? { listLocale: '' } : {}),
  });
  const open = (id: string): void => {
    navigate(path, { search: publicationSearch(id) });
  };
  const add = canCreate ? (
    <Button type="primary" onClick={() => setCreating(true)}>
      {t('pages.new')}
    </Button>
  ) : undefined;
  const buttonName = (row: Summary): string =>
    t(canCreate ? 'pages.editNamed' : 'pages.viewNamed', { title: row.title ?? t('pages.untitled') });

  return (
    <>
      <PageHeader title={t('pages.title')} description={t('pages.listHelp')} actions={add} />
      <FilterBar
        search={{ label: t('pages.search'), value: q, onChange: (value) => update('q', value.trim().slice(0, 240)) }}
        filters={[
          {
            key: 'kind',
            label: t('pages.kind'),
            value: kind,
            options: ['page', 'article'].map((value) => ({ value, label: t('pages.' + value) })),
            onChange: (value) => update('kind', value),
          },
          {
            key: 'locale',
            label: t('pages.language'),
            value: search['locale'],
            options: locales.supported.map((value) => ({ value, label: languageName(value, adminLocale) })),
            onChange: (value) => update('locale', value),
          },
        ]}
      />
      <DataList<Summary>
        label={t('pages.title')}
        rows={rows}
        rowKey={(row) => row.id}
        loading={list.isPending}
        error={list.error ?? undefined}
        onRetry={() => void list.refetch()}
        empty={<EmptyState title={t('pages.empty')} text={t('pages.emptyHelp')} />}
        columns={[
          {
            key: 'title',
            title: t('pages.name'),
            render: (row) => (
              <AdminLink to={path} search={publicationSearch(row.id)}>
                {row.title ?? t('pages.untitled')}
              </AdminLink>
            ),
          },
          { key: 'kind', title: t('pages.kind'), render: (row) => t('pages.' + row.kind) },
          {
            key: 'status',
            title: t('pages.state'),
            render: (row) => (row.status === undefined ? null : <PublicationStatus status={row.status} />),
          },
          {
            key: 'updatedAt',
            title: t('pages.updated'),
            render: (row) => (row.updatedAt === undefined ? null : <When at={row.updatedAt} />),
          },
        ]}
        actions={(row) => (
          <Button type="link" aria-label={buttonName(row)} onClick={() => open(row.id)}>
            {t(canCreate ? 'pages.edit' : 'pages.view')}
          </Button>
        )}
      />
      <Pager
        list={{
          rows,
          total,
          page,
          loading: list.isPending,
          error: list.error ?? undefined,
          hasNext: total !== undefined && page * pageSize < total,
          hasPrevious: page > 1,
          next: () => update('page', String(page + 1)),
          previous: () => update('page', page === 2 ? undefined : String(page - 1)),
          refresh: () => void list.refetch(),
        }}
      />
      {total === undefined || total === 0 ? null : <p>{t('pages.total', { total })}</p>}
      {creating ? <CreatePublication locale={locale} onClose={() => setCreating(false)} onCreated={open} /> : null}
    </>
  );
}

export function PublicationStatus({ status }: { readonly status: Status }): JSX.Element {
  const t = useText();
  return <StatusBadge tone={tones[status]}>{t('pages.status.' + status)}</StatusBadge>;
}

interface NewPublication {
  readonly title: string;
  readonly kind: Kind;
}

function CreatePublication(props: {
  readonly locale: string;
  readonly onClose: () => void;
  readonly onCreated: (id: string) => void;
}): JSX.Element {
  const t = useText();
  const client = useAdminClient();
  const cache = useQueryClient();
  const [form] = Form.useForm<NewPublication>();
  const [identity, setIdentity] = useState<string>();
  const submitting = useRef(false);
  const create = useMutation({
    mutationFn: async (values: NewPublication) => {
      if (values.kind !== 'page' && values.kind !== 'article') throw new Error(t('pages.kindRequired'));
      const id = identity ?? (await newPublication(client, values.kind));
      if (id === undefined) throw new Error(t('pages.createFailed'));
      setIdentity(id);
      const save = await draftsApi(client, id, props.locale).save({
        title: values.title.trim(),
        document: emptyDocument,
      });
      if (save === undefined) throw new Error(t('pages.saveFailed'));
      return id;
    },
    onSuccess: async (id) => {
      await cache.invalidateQueries({ queryKey: publicationsKey });
      props.onClose();
      props.onCreated(id);
    },
    onSettled: () => {
      submitting.current = false;
    },
  });

  return (
    <Modal
      open
      title={t('pages.new')}
      onCancel={() => {
        if (submitting.current) return;
        if (identity !== undefined) void cache.invalidateQueries({ queryKey: publicationsKey });
        props.onClose();
      }}
      onOk={() => form.submit()}
      okText={t('pages.create')}
      cancelText={t('pages.cancel')}
      confirmLoading={create.isPending}
      closable={!create.isPending}
      keyboard={!create.isPending}
    >
      {create.error === null ? null : <Refusal error={create.error} title={t('pages.createFailed')} />}
      {identity === undefined || create.isPending ? null : <p role="status">{t('pages.creationRetry')}</p>}
      <p>{t('pages.newLanguage', { locale: props.locale })}</p>
      <Form
        form={form}
        layout="vertical"
        disabled={create.isPending}
        onFinish={(values: NewPublication) => {
          if (submitting.current) return;
          submitting.current = true;
          create.mutate(values);
        }}
      >
        <Form.Item
          name="title"
          label={t('pages.name')}
          rules={[
            { required: true, whitespace: true, message: t('pages.titleRequired') },
            { pattern: /[\p{L}\p{N}]/u, message: t('pages.invalidTitleAddress') },
          ]}
        >
          <Input aria-label={t('pages.name')} maxLength={240} />
        </Form.Item>
        <Form.Item name="kind" label={t('pages.kind')} rules={[{ required: true, message: t('pages.kindRequired') }]}>
          <Select
            aria-label={t('pages.kind')}
            disabled={identity !== undefined || create.isPending}
            options={[
              { value: 'page', label: t('pages.page') },
              { value: 'article', label: t('pages.article') },
            ]}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
