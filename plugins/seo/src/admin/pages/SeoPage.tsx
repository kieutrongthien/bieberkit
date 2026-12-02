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

import { useAdminClient, useCan, useLanguage, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Form, Input, Skeleton, Space } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { MetadataForm } from '../components/MetadataForm.tsx';
import { readMetadata } from '../lib/metadata.ts';

interface Location {
  readonly locale: string;
  readonly slug: string;
}

export default function SeoPage(): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const canManage = useCan('seo.manage');
  const { locale: language } = useLanguage();
  const [selected, select] = useState<Location>();
  const url =
    selected === undefined
      ? undefined
      : '/api/v1/seo/meta/' + encodeURIComponent(selected.locale) + '/' + encodeURIComponent(selected.slug);
  const metadata = useQuery({
    queryKey: [url],
    enabled: url !== undefined,
    queryFn: async () => (url === undefined ? undefined : readMetadata(await client.request('GET', url))),
  });
  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Form<Location>
        layout="inline"
        initialValues={{ locale: language }}
        onFinish={({ locale, slug }) => select({ locale: locale.trim(), slug: slug.trim() })}
      >
        <Form.Item name="locale" label={text('seo.locale')} rules={[{ required: true, whitespace: true }]}>
          <Input maxLength={32} />
        </Form.Item>
        <Form.Item name="slug" label={text('seo.slug')} rules={[{ required: true, whitespace: true }]}>
          <Input maxLength={120} />
        </Form.Item>
        <Button htmlType="submit">{text('seo.load')}</Button>
      </Form>
      {metadata.isLoading && <Skeleton active />}
      {metadata.isError && (
        <Alert
          type="error"
          showIcon
          title={metadata.error.message}
          action={
            <Button type="link" onClick={() => void metadata.refetch()}>
              {text('seo.retry')}
            </Button>
          }
        />
      )}
      {url !== undefined && metadata.data !== undefined && (
        <MetadataForm key={url} url={url} initial={metadata.data} canManage={canManage} />
      )}
    </Space>
  );
}
