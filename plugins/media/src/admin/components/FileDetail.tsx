/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/FileDetail.tsx
 * @description One file of the library: its preview, the words about it first, its facts, what can be done with it and its technical details (UI-31, UI-39).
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
  Refusal,
  SaveBar,
  StatusBadge,
  Technical,
  useAction,
  useCan,
  useConfirm,
  useLanguage,
  useText,
  When,
} from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Drawer, Flex, Form, Input, Result, Skeleton } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { typeNames } from '../lib/library.ts';
import type { LibraryFile } from '../lib/library.ts';
import { sizeText } from '../lib/rules.ts';
import { useLibraryApi } from '../lib/useLibrary.ts';
import styles from './media.module.css';
import { MoveDialog } from './MoveDialog.tsx';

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
    <img className={styles.preview} src={address.data} alt={file.alt || file.filename} />
  ) : null;
}

interface Words {
  readonly alt: string;
  readonly description: string;
}

function Contents(props: {
  readonly file: LibraryFile;
  readonly changed: () => Promise<void>;
  readonly removed: () => void;
}): JSX.Element {
  const { file, changed } = props;
  const t = useText();
  const { locale } = useLanguage();
  const api = useLibraryApi();
  const confirm = useConfirm();
  const manages = useCan('media.manage');
  const { run, busy, failure } = useAction();
  const [moving, setMoving] = useState(false);
  const [form] = Form.useForm<Words>();
  const held: Partial<Words> | undefined = Form.useWatch([], form);
  const dirty =
    held !== undefined &&
    ((held.alt ?? file.alt) !== file.alt || (held.description ?? file.description) !== file.description);
  const download = (): Promise<boolean> =>
    run(async () => {
      const link = document.createElement('a');
      link.href = await api.address(file.id);
      link.download = file.filename;
      link.rel = 'noopener';
      link.click();
    });
  /** The address as it can be pasted elsewhere. That of a private file is signed and works for a few minutes. */
  const copy = (): Promise<boolean> =>
    run(
      async () => navigator.clipboard.writeText(new URL(await api.address(file.id), window.location.origin).href),
      t(file.visibility === 'private' ? 'media.copied.private' : 'media.copied'),
    );
  const save = (values: Words): Promise<boolean> =>
    run(async () => {
      await api.update(file.id, { alt: values.alt.trim() || null, description: values.description.trim() || null });
      await changed();
    }, t('media.saved'));
  const remove = async (): Promise<void> => {
    const asked = {
      title: t('media.deleteAsk', { name: file.filename }),
      text: t('media.bulk.deleteText'),
      confirm: t('media.delete'),
      danger: true,
    };
    if (!(await confirm(asked))) return;
    if (await run(() => api.remove(file.id), t('media.deleted'))) props.removed();
  };
  return (
    <>
      {failure === undefined ? null : <Refusal error={failure} />}
      <Preview file={file} />
      <Flex gap="small" wrap style={{ marginBottom: 16 }}>
        {file.status === 'ready' ? (
          <>
            <Button type="primary" onClick={() => void download()}>
              {t('media.download')}
            </Button>
            <Button onClick={() => void copy()}>{t('media.copyLink')}</Button>
          </>
        ) : null}
        {manages ? (
          <>
            <Button onClick={() => setMoving(true)}>{t('media.move')}</Button>
            <Button danger onClick={() => void remove()}>
              {t('media.delete')}
            </Button>
          </>
        ) : null}
      </Flex>
      <Form<Words>
        form={form}
        name="bk-media-file"
        layout="vertical"
        disabled={!manages}
        initialValues={{ alt: file.alt, description: file.description }}
        onFinish={(values) => void save(values)}
      >
        <Form.Item label={t('media.alt')} name="alt" extra={t('media.altHelp')} rules={[{ max: 500 }]}>
          <Input />
        </Form.Item>
        <Form.Item label={t('media.description')} name="description" rules={[{ max: 2000 }]}>
          <Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} />
        </Form.Item>
      </Form>
      <dl className="bk-facts">
        <div>
          <dt>{t('media.column.kind')}</dt>
          <dd>{`${t(`media.kind.${file.kind}`)}, ${typeNames([file.contentType])}`}</dd>
        </div>
        <div>
          <dt>{t('media.column.size')}</dt>
          <dd>{sizeText(file.size, locale)}</dd>
        </div>
        <div>
          <dt>{t('media.column.visibility')}</dt>
          <dd>{t(`media.visibility.${file.visibility}.help`)}</dd>
        </div>
        <div>
          <dt>{t('media.column.status')}</dt>
          <dd>
            <StatusBadge tone={file.status === 'ready' ? 'success' : file.status === 'rejected' ? 'danger' : 'warning'}>
              {t(`media.status.${file.status}`)}
            </StatusBadge>
          </dd>
        </div>
        {file.createdAt === '' ? null : (
          <div>
            <dt>{t('media.column.added')}</dt>
            <dd>
              <When at={file.createdAt} />
            </dd>
          </div>
        )}
      </dl>
      <Technical
        items={[
          { label: t('media.technical.id'), value: file.id },
          { label: t('media.technical.type'), value: file.contentType },
          ...(file.checksum === '' ? [] : [{ label: 'SHA-256', value: file.checksum }]),
        ]}
      />
      <SaveBar dirty={dirty} busy={busy} onSave={() => form.submit()} onDiscard={() => form.resetFields()} />
      {moving ? (
        <MoveDialog
          title={t('media.move')}
          top={t('media.folder.unfiled')}
          done={t('media.moved')}
          onClose={() => setMoving(false)}
          move={async (to) => {
            await api.update(file.id, { folderId: to.at(-1) ?? null });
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
        <Contents
          // The form takes the values of the file again after a save.
          key={`${found.data.alt}\n${found.data.description}`}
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
