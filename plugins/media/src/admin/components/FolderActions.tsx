/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/FolderActions.tsx
 * @description What may be done with a folder, from its menu: a new folder inside, a new name, a move and a delete, each with its question or its window (UI-31, MED-05).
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

import { Icon, Refusal, useAction, useConfirm, useText } from '@bieberkit/admin-antd';
import { useQueryClient } from '@tanstack/react-query';
import { App, Button, Dropdown, Form, Input, Modal } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import type { FolderRef } from '../lib/library.ts';
import { folderPlace, trailOfPlace } from '../lib/place.ts';
import type { Place } from '../lib/place.ts';
import { useLibraryApi } from '../lib/useLibrary.ts';
import { MoveDialog } from './MoveDialog.tsx';
import { useMoves } from './useMoves.ts';

export type FolderAction =
  /** A new folder in the folder that the ids of `path` lead to, or at the top. */
  | { readonly type: 'new'; readonly path: readonly string[] }
  | { readonly type: 'rename' | 'move' | 'delete'; readonly folder: FolderRef };

/** The button of a folder that opens what may be done with it. */
export function FolderMenu(props: {
  readonly folder: FolderRef;
  readonly act: (action: FolderAction) => void;
}): JSX.Element {
  const t = useText();
  const { folder, act } = props;
  return (
    <Dropdown
      trigger={['click']}
      menu={{
        items: [
          { key: 'new', label: t('media.folder.newInside'), onClick: () => act({ type: 'new', path: folder.path }) },
          { key: 'rename', label: t('media.folder.rename'), onClick: () => act({ type: 'rename', folder }) },
          { key: 'move', label: t('media.folder.move'), onClick: () => act({ type: 'move', folder }) },
          {
            key: 'delete',
            danger: true,
            label: t('media.folder.delete'),
            onClick: () => act({ type: 'delete', folder }),
          },
        ],
      }}
    >
      <Button
        type="text"
        size="small"
        icon={<Icon names={['more']} size={16} />}
        aria-label={t('media.folder.actions', { name: folder.name })}
      />
    </Dropdown>
  );
}

/** The windows of the actions, and the function that starts one. */
export function useFolderActions(options: {
  readonly place: Place;
  readonly go: (place: Place) => void;
  readonly changed: () => void;
}): { readonly act: (action: FolderAction) => void; readonly windows: JSX.Element } {
  const t = useText();
  const api = useLibraryApi();
  const queries = useQueryClient();
  const confirm = useConfirm();
  const { message } = App.useApp();
  const moves = useMoves(options);
  const { run, busy, failure, clear } = useAction();
  const [open, setOpen] = useState<FolderAction | undefined>();
  const reread = (): Promise<void> => queries.invalidateQueries({ queryKey: ['media', 'folders'] });
  const close = (): void => {
    clear();
    setOpen(undefined);
  };

  const remove = async (folder: FolderRef): Promise<void> => {
    const asked = {
      title: t('media.folder.deleteAsk', { name: folder.name }),
      text: t('media.folder.deleteText'),
      confirm: t('media.delete'),
      danger: true,
    };
    if (!(await confirm(asked))) return;
    try {
      await api.removeFolder(folder.id);
    } catch (error) {
      void message.error(error instanceof Error ? error.message : t('media.file.failed'));
      return;
    }
    void message.success(t('media.folder.deleted'));
    // What was open in it is gone with it.
    const trail = trailOfPlace(options.place);
    if (trail.includes(folder.id)) options.go(folderPlace(folder.path.slice(0, -1)));
    await reread();
  };
  const act = (action: FolderAction): void => {
    if (action.type === 'delete') void remove(action.folder);
    else setOpen(action);
  };

  const save = async (name: string): Promise<void> => {
    const done = await run(async () => {
      if (open?.type === 'rename') await api.renameFolder(open.folder.id, name);
      else if (open?.type === 'new') await api.createFolder(name, open.path.at(-1));
      await reread();
    });
    if (done) setOpen(undefined);
  };

  const windows = (
    <>
      <Modal
        open={open?.type === 'new' || open?.type === 'rename'}
        title={t(open?.type === 'rename' ? 'media.folder.rename' : 'media.folder.new')}
        footer={null}
        destroyOnHidden
        onCancel={close}
      >
        {failure === undefined ? null : <Refusal error={failure} />}
        <Form
          name="bk-folder"
          layout="vertical"
          requiredMark={false}
          initialValues={{ name: open?.type === 'rename' ? open.folder.name : '' }}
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
      {open?.type === 'move' ? (
        <MoveDialog
          title={t('media.folder.move')}
          top={t('media.folder.top')}
          leaveOut={open.folder.id}
          onClose={close}
          move={(to) => moves({ folder: open.folder.id }, to)}
        />
      ) : null}
    </>
  );
  return { act, windows };
}
