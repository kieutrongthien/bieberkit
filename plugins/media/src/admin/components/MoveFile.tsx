/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/MoveFile.tsx
 * @description Choosing the folder that a file moves to, by going through the folders (MED-05, UI-31).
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

import { Refusal, useAction, useText } from '@bieberkit/admin-antd';
import { Button, Flex, Modal, Skeleton, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import type { Folder } from '../lib/library.ts';
import { useFolders } from '../lib/useLibrary.ts';

export function MoveFile(props: {
  readonly onClose: () => void;
  /** `null` is the top, in no folder. */
  readonly move: (folderId: string | null) => Promise<void>;
  /** Whether a move that is done says so. A move of many files says what happened to each itself. */
  readonly note?: boolean;
}): JSX.Element {
  const t = useText();
  const { run, busy, failure } = useAction();
  const [trail, setTrail] = useState<readonly Folder[]>([]);
  const current = trail.at(-1);
  const children = useFolders(current?.id);
  const move = async (): Promise<void> => {
    const done = await run(() => props.move(current?.id ?? null), props.note === false ? undefined : t('media.moved'));
    if (done) props.onClose();
  };
  return (
    <Modal open title={t('media.move')} footer={null} onCancel={props.onClose}>
      {failure === undefined ? null : <Refusal error={failure} />}
      <Typography.Paragraph>
        {t('media.move.to', { name: [t('media.folder.all'), ...trail.map((folder) => folder.name)].join(' / ') })}
      </Typography.Paragraph>
      {children.isPending ? <Skeleton active /> : null}
      <Flex gap="small" wrap style={{ marginBottom: 16 }}>
        {current === undefined ? null : (
          <Button type="dashed" onClick={() => setTrail(trail.slice(0, -1))}>
            {t('media.move.up')}
          </Button>
        )}
        {(children.data ?? []).map((folder) => (
          <Button
            key={folder.id}
            aria-label={t('media.folder.open', { name: folder.name })}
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
