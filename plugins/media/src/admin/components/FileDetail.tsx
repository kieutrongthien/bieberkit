/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/FileDetail.tsx
 * @description One file: its preview and facts, its description and folder, downloading it and deleting it (MED-02 to MED-04, UI-31).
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

import { Refusal, useAction, useCan, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Descriptions, Drawer, Flex, Form, Input, Popconfirm, Result, Skeleton } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import type { LibraryFile } from '../lib/library.ts';
import { sizeText } from '../lib/rules.ts';
import { useLibraryApi } from '../lib/useLibrary.ts';
import { MoveFile } from './MoveFile.tsx';

function Preview(props: { readonly file: LibraryFile }): JSX.Element | null {
  const { file } = props;
  const api = useLibraryApi();
  const picture = file.status === 'ready' && file.kind === 'image';
  const address = useQuery({
    queryKey: ['media-url', file.id],
    queryFn: () => api.address(file.id),
    enabled: picture,
    retry: false,
  });
  return picture && address.data !== undefined ? (
    <img
      src={address.data}
      alt={file.alt || file.filename}
      style={{ maxWidth: '100%', maxHeight: 320, borderRadius: 8, marginBottom: 16 }}
    />
  ) : null;
}

function Facts(props: {
  readonly file: LibraryFile;
  readonly changed: () => Promise<void>;
  readonly removed: () => void;
}): JSX.Element {
  const { file, changed } = props;
  const t = useText();
  const api = useLibraryApi();
  const manages = useCan('media.manage');
  const { run, busy, failure } = useAction();
  const [moving, setMoving] = useState(false);
  const download = (): Promise<boolean> =>
    run(async () => {
      const link = document.createElement('a');
      link.href = await api.address(file.id);
      link.download = file.filename;
      link.rel = 'noopener';
      link.click();
    });
  const save = (values: { alt: string; description: string }): Promise<boolean> =>
    run(async () => {
      await api.update(file.id, { alt: values.alt.trim() || null, description: values.description.trim() || null });
      await changed();
    }, t('media.saved'));
  const remove = async (): Promise<void> => {
    if (await run(() => api.remove(file.id), t('media.deleted'))) props.removed();
  };
  return (
    <>
      {failure === undefined ? null : <Refusal error={failure} />}
      <Preview file={file} />
      <Descriptions
        column={1}
        size="small"
        items={[
          { key: 'type', label: t('media.column.kind'), children: file.contentType },
          { key: 'size', label: t('media.column.size'), children: sizeText(file.size) },
          { key: 'status', label: t('media.column.status'), children: t(`media.status.${file.status}`) },
          {
            key: 'visibility',
            label: t('media.column.visibility'),
            children: t(`media.visibility.${file.visibility}`),
          },
          ...(file.checksum === ''
            ? []
            : [
                {
                  key: 'checksum',
                  label: 'SHA-256',
                  children: <span style={{ overflowWrap: 'anywhere' }}>{file.checksum}</span>,
                },
              ]),
        ]}
      />
      <Flex gap="small" wrap style={{ margin: '12px 0 16px' }}>
        {file.status === 'ready' ? <Button onClick={() => void download()}>{t('media.download')}</Button> : null}
        {manages ? (
          <>
            <Button onClick={() => setMoving(true)}>{t('media.move')}</Button>
            <Popconfirm title={t('media.deleteAsk')} onConfirm={() => void remove()}>
              <Button danger>{t('media.delete')}</Button>
            </Popconfirm>
          </>
        ) : null}
      </Flex>
      <Form
        name="bk-media-file"
        layout="vertical"
        disabled={!manages}
        initialValues={{ alt: file.alt, description: file.description }}
        onFinish={(values: { alt: string; description: string }) => void save(values)}
      >
        <Form.Item label={t('media.alt')} name="alt" extra={t('media.altHelp')} rules={[{ max: 500 }]}>
          <Input />
        </Form.Item>
        <Form.Item label={t('media.description')} name="description" rules={[{ max: 2000 }]}>
          <Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} />
        </Form.Item>
        {manages ? (
          <Button type="primary" htmlType="submit" loading={busy}>
            {t('media.save')}
          </Button>
        ) : null}
      </Form>
      {moving ? (
        <MoveFile
          onClose={() => setMoving(false)}
          move={async (folderId) => {
            await api.update(file.id, { folderId });
            await changed();
          }}
        />
      ) : null}
    </>
  );
}

export function FileDetail(props: {
  readonly id: string;
  readonly onClose: () => void;
  /** The list is read again after a change. */
  readonly changed: () => void;
}): JSX.Element {
  const t = useText();
  const api = useLibraryApi();
  const found = useQuery({
    queryKey: ['media', 'file', props.id],
    queryFn: async () => (await api.get(props.id)) ?? null,
  });
  const changed = async (): Promise<void> => {
    props.changed();
    await found.refetch();
  };
  return (
    <Drawer open size="large" title={found.data?.filename ?? t('media.file.title')} onClose={props.onClose}>
      {found.isPending ? <Skeleton active /> : null}
      {found.isError ? <Refusal error={found.error} /> : null}
      {found.data === null ? <Result status="404" title={t('media.missing')} /> : null}
      {found.data ? (
        <Facts
          file={found.data}
          changed={changed}
          removed={() => {
            props.changed();
            props.onClose();
          }}
        />
      ) : null}
    </Drawer>
  );
}
