/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/Folders.tsx
 * @description The folders of the library as a side column: where one is, the folders in it, and making, renaming and deleting one (UI-31, MED-05).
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

import { Icon, Refusal, useAction, useAdminNavigate, useCan, useConfirm, useText } from '@bieberkit/admin-antd';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { Button, Flex, Form, Input, Modal } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { foldersKey, useFolders, useLibraryApi } from '../lib/useLibrary.ts';
import styles from './media.module.css';

/** The names of the folders that are open: each is among the folders of the one before it. */
function useNames(trail: readonly string[]): readonly string[] {
  const api = useLibraryApi();
  const found = useQueries({
    queries: trail.map((_id, depth) => {
      const parent = depth === 0 ? undefined : trail[depth - 1];
      return { queryKey: foldersKey(parent), queryFn: () => api.folders(parent) };
    }),
  });
  return trail.map((id, depth) => found[depth]?.data?.find((folder) => folder.id === id)?.name ?? '…');
}

export function Folders(props: { readonly trail: readonly string[] }): JSX.Element {
  const { trail } = props;
  const t = useText();
  const api = useLibraryApi();
  const navigate = useAdminNavigate();
  const queries = useQueryClient();
  const confirm = useConfirm();
  const manages = useCan('media.manage');
  const { run, busy, failure, clear } = useAction();
  const [naming, setNaming] = useState<'new' | 'rename' | undefined>();
  const current = trail.at(-1);
  const names = useNames(trail);
  const children = useFolders(current);
  const go = (next: readonly string[]): void => {
    clear();
    navigate('/media', { search: next.length === 0 ? {} : { folder: next.join('.') } });
  };
  const reread = (): Promise<void> => queries.invalidateQueries({ queryKey: ['media', 'folders'] });
  const save = async (name: string): Promise<void> => {
    const done = await run(async () => {
      if (naming === 'rename' && current !== undefined) await api.renameFolder(current, name);
      else await api.createFolder(name, current);
      await reread();
    });
    if (done) setNaming(undefined);
  };
  const remove = async (): Promise<void> => {
    if (current === undefined) return;
    const asked = {
      title: t('media.folder.deleteAsk', { name: names.at(-1) ?? '' }),
      text: t('media.folder.deleteText'),
      confirm: t('media.delete'),
      danger: true,
    };
    if (!(await confirm(asked))) return;
    if (!(await run(() => api.removeFolder(current), t('media.folder.deleted')))) return;
    await reread();
    go(trail.slice(0, -1));
  };
  return (
    <>
      {failure === undefined || naming !== undefined ? null : <Refusal error={failure} />}
      <nav aria-label={t('media.folder.where')}>
        <ol className={styles.folders}>
          <li>
            <Button
              type={trail.length === 0 ? 'default' : 'text'}
              aria-current={trail.length === 0 ? 'page' : undefined}
              onClick={() => go([])}
            >
              {t('media.folder.all')}
            </Button>
          </li>
          {trail.map((id, depth) => (
            <li key={id} style={{ paddingInlineStart: (depth + 1) * 12 }}>
              <Button
                type={depth === trail.length - 1 ? 'default' : 'text'}
                aria-current={depth === trail.length - 1 ? 'page' : undefined}
                onClick={() => go(trail.slice(0, depth + 1))}
              >
                {names[depth]}
              </Button>
            </li>
          ))}
        </ol>
      </nav>
      {(children.data ?? []).length === 0 ? null : (
        <ul className={styles.folders} style={{ paddingInlineStart: (trail.length + 1) * 12 }}>
          {(children.data ?? []).map((folder) => (
            <li key={folder.id}>
              <Button
                type="text"
                icon={<Icon names={['folder']} size={16} />}
                aria-label={t('media.folder.open', { name: folder.name })}
                onClick={() => go([...trail, folder.id])}
              >
                {folder.name}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {manages ? (
        <Flex gap="small" wrap>
          <Button onClick={() => setNaming('new')}>{t('media.folder.new')}</Button>
          {current === undefined ? null : (
            <>
              <Button onClick={() => setNaming('rename')}>{t('media.folder.rename')}</Button>
              <Button danger loading={busy && naming === undefined} onClick={() => void remove()}>
                {t('media.folder.delete')}
              </Button>
            </>
          )}
        </Flex>
      ) : null}
      <Modal
        open={naming !== undefined}
        title={t(naming === 'rename' ? 'media.folder.rename' : 'media.folder.new')}
        footer={null}
        destroyOnHidden
        onCancel={() => {
          clear();
          setNaming(undefined);
        }}
      >
        {failure === undefined ? null : <Refusal error={failure} />}
        <Form
          name="bk-folder"
          layout="vertical"
          requiredMark={false}
          initialValues={{ name: naming === 'rename' ? names.at(-1) : '' }}
          onFinish={(values: { name: string }) => void save(values.name.trim())}
        >
          <Form.Item
            label={t('media.folder.name')}
            name="name"
            rules={[{ required: true, whitespace: true, max: 120 }]}
          >
            <Input autoFocus />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={busy}>
            {t('media.save')}
          </Button>
        </Form>
      </Modal>
    </>
  );
}
