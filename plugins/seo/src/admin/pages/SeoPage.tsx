/**
 * BieberKit
 *
 * @file        plugins/seo/src/admin/pages/SeoPage.tsx
 * @description Loads search metadata for a selected published translation.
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
  EmptyState,
  FormSection,
  PageHeader,
  Refusal,
  useAdminClient,
  useAdminNavigate,
  useAdminSearch,
  useCan,
  useLanguage,
  useText,
} from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { AdminApiError } from '@bieberkit/admin-core';
import { Button, Form, Input, Pagination, Select, Skeleton, Space } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { MetadataForm } from '../components/MetadataForm.tsx';
import { readMetadata } from '../lib/metadata.ts';

interface Published {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
}
function publishedList(value: unknown): { rows: Published[]; total: number } {
  if (typeof value !== 'object' || value === null || !('data' in value) || !Array.isArray(value.data))
    return { rows: [], total: 0 };
  const rows = value.data.flatMap((item: unknown) => {
    if (
      typeof item !== 'object' ||
      item === null ||
      !('id' in item) ||
      typeof item.id !== 'string' ||
      !('publishedSlug' in item) ||
      typeof item.publishedSlug !== 'string'
    )
      return [];
    return [
      {
        id: item.id,
        slug: item.publishedSlug,
        title: 'title' in item && typeof item.title === 'string' ? item.title : item.publishedSlug,
      },
    ];
  });
  return { rows, total: 'total' in value && typeof value.total === 'number' ? value.total : rows.length };
}
function PublishedPicker({
  locale,
  value,
  title,
  onChange,
}: {
  readonly locale: string;
  readonly value: string | undefined;
  readonly title: string | undefined;
  readonly onChange: (slug: string, title: string) => void;
}): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const [q, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['seo-publications', locale, q, page],
    queryFn: async () =>
      publishedList(
        await client.request(
          'GET',
          '/api/v1/pages/publications?' + new URLSearchParams({ locale, q, page: String(page), published: 'true' }),
        ),
      ),
  });
  const choices = query.data?.rows ?? [];
  return (
    <Space orientation="vertical" style={{ width: '100%' }}>
      {query.isError && (
        <>
          <Refusal error={query.error} />
          <Button onClick={() => void query.refetch()}>{text('seo.retry')}</Button>
        </>
      )}
      <Select
        style={{ width: '100%' }}
        aria-label={text('seo.choose')}
        placeholder={text('seo.choose')}
        value={value ?? null}
        labelRender={({ label, value: selected }) => title ?? label ?? String(selected)}
        loading={query.isPending}
        showSearch={{
          filterOption: false,
          onSearch: (next: string) => {
            setQuery(next);
            setPage(1);
          },
        }}
        options={choices.map((row) => ({ value: row.slug, label: row.title }))}
        notFoundContent={
          query.isError ? text('seo.listFailed') : query.isPending ? text('seo.loading') : text('seo.noPublished')
        }
        onChange={(slug: string) => {
          const row = choices.find((choice) => choice.slug === slug);
          if (row !== undefined) onChange(slug, row.title);
        }}
      />
      <Pagination
        size="small"
        current={page}
        total={query.data?.total ?? 0}
        pageSize={50}
        showSizeChanger={false}
        hideOnSinglePage
        onChange={setPage}
      />
    </Space>
  );
}

export default function SeoPage(): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const navigate = useAdminNavigate();
  const search = useAdminSearch();
  const canManage = useCan('seo.manage');
  const canRead = useCan('pages.read');
  const { locale: language } = useLanguage();
  const locale = search['locale'] ?? language;
  const slug = search['slug'];
  const [titles, setTitles] = useState<Readonly<Record<string, string>>>({});
  const title = slug === undefined ? undefined : titles[locale + '/' + slug];
  const url =
    slug === undefined ? undefined : '/api/v1/seo/meta/' + encodeURIComponent(locale) + '/' + encodeURIComponent(slug);
  const metadata = useQuery({
    queryKey: [url],
    enabled: url !== undefined,
    queryFn: async () => (url === undefined ? undefined : readMetadata(await client.request('GET', url))),
  });
  const open = (next: { locale: string; slug?: string }) =>
    navigate('/site-seo', { search: { locale: next.locale, ...(next.slug === undefined ? {} : { slug: next.slug }) } });
  const manual = (
    <Form<{ slug: string }>
      key={locale + '/' + (slug ?? '')}
      layout="vertical"
      initialValues={{ slug: slug ?? '' }}
      onFinish={({ slug: next }) => open({ locale, slug: next.trim() })}
    >
      <Form.Item name="slug" label={text('seo.slug')} rules={[{ required: true, whitespace: true }]}>
        <Input maxLength={120} placeholder="sample-post" />
      </Form.Item>
      <Button htmlType="submit">{text('seo.load')}</Button>
    </Form>
  );
  return (
    <>
      <PageHeader title={text('seo.title')} description={text('seo.help')} />
      <div className="bk-sheet bk-form-sheet">
        <FormSection title={text('seo.selectTitle')} description={text('seo.selectHelp')}>
          <Form<{ locale: string }>
            key={locale}
            layout="vertical"
            initialValues={{ locale }}
            onFinish={({ locale: next }) => {
              if (next.trim() !== '' && next.trim() !== locale) open({ locale: next.trim() });
            }}
          >
            <Form.Item name="locale" label={text('seo.locale')} rules={[{ required: true, whitespace: true }]}>
              <Input maxLength={32} placeholder="en, vi, zh" />
            </Form.Item>
            <Button htmlType="submit">{text('seo.changeLanguage')}</Button>
          </Form>
          <div style={{ marginTop: 16 }}>
            {canRead ? (
              <>
                <PublishedPicker
                  key={locale}
                  locale={locale}
                  value={slug}
                  title={title}
                  onChange={(next, name) => {
                    setTitles((held) => ({ ...held, [locale + '/' + next]: name }));
                    open({ locale, slug: next });
                  }}
                />
                <details className="bk-technical" style={{ marginTop: 16 }}>
                  <summary>{text('seo.manual')}</summary>
                  {manual}
                </details>
              </>
            ) : (
              manual
            )}
          </div>
        </FormSection>
        {url === undefined ? (
          <EmptyState title={text('seo.choose')} text={text('seo.selectHelp')} />
        ) : metadata.isLoading ? (
          <Skeleton active />
        ) : metadata.isError &&
          metadata.error instanceof AdminApiError &&
          metadata.error.code === 'SEO_PAGE_NOT_FOUND' ? (
          <EmptyState title={text('seo.missing')} text={text('seo.missingHelp')} />
        ) : metadata.isError ? (
          <>
            <Refusal error={metadata.error} />
            <Button onClick={() => void metadata.refetch()}>{text('seo.retry')}</Button>
          </>
        ) : (
          metadata.data !== undefined && (
            <MetadataForm
              key={url}
              url={url}
              initial={metadata.data}
              canManage={canManage}
              {...(title === undefined ? {} : { publicationTitle: title })}
            />
          )
        )}
      </div>
    </>
  );
}
