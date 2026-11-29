/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/BulkFiles.tsx
 * @description What can be done with the chosen files: move or delete them, one call each, with the answer for each (UI-31, UI-40).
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

import { runForEach, SelectionBar, useConfirm, useText } from '@bieberkit/admin-antd';
import type { BulkOutcomes, Selection } from '@bieberkit/admin-antd';
import { Button } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import type { LibraryFile } from '../lib/library.ts';
import { useLibraryApi } from '../lib/useLibrary.ts';
import { MoveDialog } from './MoveDialog.tsx';

export function BulkFiles(props: {
  readonly selection: Selection<LibraryFile>;
  readonly onDone: (outcome: BulkOutcomes) => void;
}): JSX.Element {
  const { selection } = props;
  const t = useText();
  const api = useLibraryApi();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [moving, setMoving] = useState(false);
  const chosen = selection.rows;
  const each = async (task: (file: LibraryFile) => Promise<unknown>): Promise<void> => {
    setBusy(true);
    const outcome = await runForEach(chosen, task, (file) => file.filename, t('media.bulk.noAnswer'));
    setBusy(false);
    selection.clear();
    props.onDone(outcome);
  };
  const remove = async (): Promise<void> => {
    const asked = {
      title: t('media.bulk.deleteTitle', { count: chosen.length }),
      text: t('media.bulk.deleteText'),
      confirm: t('media.delete'),
      danger: true,
    };
    if (await confirm(asked)) await each((file) => api.remove(file.id));
  };
  return (
    <>
      <SelectionBar count={chosen.length} onClear={selection.clear}>
        <Button disabled={busy} onClick={() => setMoving(true)}>
          {t('media.move')}
        </Button>
        <Button danger disabled={busy} onClick={() => void remove()}>
          {t('media.delete')}
        </Button>
      </SelectionBar>
      {moving ? (
        <MoveDialog
          title={t('media.move')}
          top={t('media.folder.unfiled')}
          onClose={() => setMoving(false)}
          // Each file answers for itself, so one that is refused does not stop the others.
          move={(to) => each((file) => api.update(file.id, { folderId: to.at(-1) ?? null }))}
        />
      ) : null}
    </>
  );
}
