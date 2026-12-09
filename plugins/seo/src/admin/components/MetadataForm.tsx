/**
 * BieberKit
 *
 * @file        plugins/seo/src/admin/components/MetadataForm.tsx
 * @description Edits the search fields used on a published page.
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

import { FormSection, Refusal, SaveBar, useAdminClient, useText } from '@bieberkit/admin-antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { App, Form, Input, Select } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { readMetadata } from '../lib/metadata.ts';
import type { MetadataInput } from '../lib/metadata.ts';
interface Props {
  readonly url: string;
  readonly initial: MetadataInput;
  readonly canManage: boolean;
  readonly publicationTitle?: string;
}
export function MetadataForm({ url, initial, canManage, publicationTitle }: Props): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const query = useQueryClient();
  const { message } = App.useApp();
  const [form] = Form.useForm<MetadataInput>();
  const [saved, setSaved] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const title: string | undefined = Form.useWatch('title', form);
  const description: string | undefined = Form.useWatch('description', form);
  const canonical: string | undefined = Form.useWatch('canonical', form);
  const save = useMutation({
    mutationFn: async ({ robots, ...fields }: MetadataInput) =>
      readMetadata(await client.request('PUT', url, { body: robots === '' ? fields : { ...fields, robots } })),
    onSuccess: (metadata) => {
      form.setFieldsValue(metadata);
      setSaved(metadata);
      setDirty(false);
      query.setQueryData([url], metadata);
      void message.success(text('seo.saved'));
    },
  });
  return (
    <Form<MetadataInput>
      form={form}
      layout="vertical"
      initialValues={initial}
      disabled={!canManage || save.isPending}
      onValuesChange={() => {
        setDirty(true);
        save.reset();
      }}
      onFinish={(value) => {
        if (canManage && !save.isPending) save.mutate(value);
      }}
    >
      <FormSection title={text('seo.searchTitle')} description={text('seo.searchHelp')}>
        <Form.Item name="title" label={text('seo.metaTitle')} extra={text('seo.titleHelp')}>
          <Input maxLength={240} showCount />
        </Form.Item>
        <Form.Item name="description" label={text('seo.description')} extra={text('seo.descriptionHelp')}>
          <Input.TextArea maxLength={1000} rows={3} showCount />
        </Form.Item>
        <figure className="bk-preview">
          <figcaption>{text('seo.preview')}</figcaption>
          <small>{canonical || text('seo.automatic')}</small>
          <p>
            <strong>{title || publicationTitle || text('seo.previewTitle')}</strong>
          </p>
          <p>{description || text('seo.previewDescription')}</p>
        </figure>
      </FormSection>
      <FormSection title={text('seo.social')} description={text('seo.socialHelp')}>
        <Form.Item name="image" label={text('seo.image')}>
          <Input inputMode="url" maxLength={2048} placeholder="https://" />
        </Form.Item>
      </FormSection>
      <details className="bk-technical">
        <summary>{text('seo.advanced')}</summary>
        <FormSection title={text('seo.advanced')} description={text('seo.advancedHelp')}>
          <Form.Item name="canonical" label={text('seo.canonical')}>
            <Input inputMode="url" maxLength={2048} placeholder="https://" />
          </Form.Item>
          <Form.Item name="robots" label={text('seo.robots')}>
            <Select
              virtual={false}
              options={[
                { value: '', label: text('seo.automatic') },
                { value: 'index', label: text('seo.index') },
                { value: 'noindex', label: text('seo.noindex') },
              ]}
            />
          </Form.Item>
        </FormSection>
      </details>
      {save.isError && <Refusal error={save.error} />}
      {canManage && (
        <SaveBar
          dirty={dirty}
          busy={save.isPending}
          onSave={() => form.submit()}
          onDiscard={() => {
            form.setFieldsValue(saved);
            setDirty(false);
            save.reset();
          }}
        />
      )}
    </Form>
  );
}
