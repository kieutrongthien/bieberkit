/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/MoveDialog.tsx
 * @description Where to move files or a folder: the folders are walked through one level at a time, which works with a keyboard and on a phone (UI-31, MED-05).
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

import { Icon, Refusal, useAction, useText } from '@bieberkit/admin-antd';
import { Button, Flex, Modal, Skeleton, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import type { Folder } from '../lib/library.ts';
import { useFolders } from '../lib/useLibrary.ts';

export function MoveDialog(props: {
  readonly title: string;
  /** What the top is called: no folder for a file, the top level for a folder. */
  readonly top: string;
  readonly onClose: () => void;
  /** Moves to the folder that the ids of `to` lead to, or to the top for none. */
  readonly move: (to: readonly string[]) => Promise<unknown>;
  /** What is said when it is done. A move of many files says what happened to each itself. */
  readonly done?: string;
  /** The folder that moves: neither it nor what it holds is a place for it. */
  readonly leaveOut?: string;
}): JSX.Element {
  const t = useText();
  const { run, busy, failure } = useAction();
  const [trail, setTrail] = useState<readonly Folder[]>([]);
  const current = trail.at(-1);
  const children = useFolders(current?.id);
  const move = async (): Promise<void> => {
    if (await run(() => props.move(trail.map((folder) => folder.id)), props.done)) props.onClose();
  };
  const offered = (children.data ?? []).filter((folder) => folder.id !== props.leaveOut);
  return (
    <Modal open title={props.title} footer={null} onCancel={props.onClose}>
      {failure === undefined ? null : <Refusal error={failure} />}
      <Typography.Paragraph>
        {t('media.move.to', { name: [props.top, ...trail.map((folder) => folder.name)].join(' / ') })}
      </Typography.Paragraph>
      {children.isPending ? <Skeleton active /> : null}
      <Flex vertical gap="small" align="flex-start" style={{ marginBottom: 16 }}>
        {current === undefined ? null : (
          <Button type="dashed" onClick={() => setTrail(trail.slice(0, -1))}>
            {t('media.move.up')}
          </Button>
        )}
        {offered.map((folder) => (
          <Button
            key={folder.id}
            type="text"
            icon={<Icon names={['folder']} size={16} />}
            onClick={() => setTrail([...trail, folder])}
          >
            {folder.name}
          </Button>
        ))}
      </Flex>
      <Button type="primary" loading={busy} onClick={() => void move()}>
        {t('media.move.here')}
      </Button>
    </Modal>
  );
}
