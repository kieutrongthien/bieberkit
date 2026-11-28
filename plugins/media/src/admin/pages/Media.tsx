/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/pages/Media.tsx
 * @description The media library at `/media`: folders, upload, filters, and the files, with the one that the address names open (UI-31, UI-35 slot 2).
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
  Pager,
  Refusal,
  useAdminNavigate,
  useAdminSearch,
  useCan,
  useCursorList,
  useLanguage,
  useText,
} from '@bieberkit/admin-antd';
import { Button, Flex, Input, Select, Tag } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { FileDetail } from '../components/FileDetail.tsx';
import { Folders } from '../components/Folders.tsx';
import { Upload } from '../components/Upload.tsx';
import { FILES, KINDS, readItem, STATUSES, trailOf, VISIBILITIES } from '../lib/library.ts';
import type { LibraryFile } from '../lib/library.ts';
import { sizeText } from '../lib/rules.ts';

export default function Media(): JSX.Element {
  const t = useText();
  const { locale } = useLanguage();
  const navigate = useAdminNavigate();
  const uploads = useCan('media.upload');
  const { folder, file } = useAdminSearch();
  const trail = trailOf(folder);
  const folderId = trail.at(-1);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('');
  const [visibility, setVisibility] = useState('');
  const list = useCursorList<LibraryFile>({
    path: FILES,
    query: { pageSize: 20, q, kind, status, visibility, folderId },
    read: readItem,
  });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const open = (id: string | undefined): void =>
    navigate('/media', {
      search: {
        ...(trail.length === 0 ? {} : { folder: trail.join('.') }),
        ...(id === undefined ? {} : { file: id }),
      },
      replace: true,
    });
  const filter = (
    label: string,
    value: string,
    set: (next: string) => void,
    values: readonly string[],
    prefix: string,
  ): JSX.Element => (
    <Select
      aria-label={label}
      value={value}
      onChange={set}
      style={{ minWidth: 150 }}
      options={[
        { value: '', label: `${label}: ${t('media.any')}` },
        ...values.map((item) => ({ value: item, label: t(`${prefix}.${item}`) })),
      ]}
    />
  );
  return (
    <>
      <Folders trail={trail} />
      {uploads ? <Upload folderId={folderId} uploaded={list.refresh} /> : null}
      <Flex gap="small" wrap style={{ marginBottom: 12 }}>
        <Input.Search
          aria-label={t('media.search')}
          placeholder={t('media.search')}
          allowClear
          style={{ maxWidth: 260 }}
          onSearch={(value) => setQ(value.trim())}
        />
        {filter(t('media.column.kind'), kind, setKind, KINDS, 'media.kind')}
        {filter(t('media.column.status'), status, setStatus, STATUSES, 'media.status')}
        {filter(t('media.column.visibility'), visibility, setVisibility, VISIBILITIES, 'media.visibility')}
      </Flex>
      {list.error === undefined ? null : <Refusal error={list.error} title={t('media.loadError')} />}
      <DataList<LibraryFile>
        label={t('media.nav')}
        rows={list.rows}
        rowKey={(item) => item.id}
        loading={list.loading}
        empty={t('media.none')}
        columns={[
          {
            key: 'name',
            title: t('media.column.name'),
            render: (item) => (
              <Button
                type="link"
                style={{ padding: 0, height: 'auto', whiteSpace: 'normal' }}
                onClick={() => open(item.id)}
              >
                {item.filename}
              </Button>
            ),
          },
          { key: 'kind', title: t('media.column.kind'), render: (item) => t(`media.kind.${item.kind}`) },
          { key: 'size', title: t('media.column.size'), render: (item) => sizeText(item.size) },
          {
            key: 'status',
            title: t('media.column.status'),
            render: (item) => <Tag>{t(`media.status.${item.status}`)}</Tag>,
          },
          {
            key: 'visibility',
            title: t('media.column.visibility'),
            render: (item) => t(`media.visibility.${item.visibility}`),
          },
          {
            key: 'added',
            title: t('media.column.added'),
            render: (item) => (item.createdAt === '' ? '' : date.format(new Date(item.createdAt))),
          },
        ]}
      />
      <Pager list={list} />
      {file === undefined ? null : (
        <FileDetail key={file} id={file} onClose={() => open(undefined)} changed={list.refresh} />
      )}
    </>
  );
}
