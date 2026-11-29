/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/FolderCards.tsx
 * @description The folders of the place that is open, above its files: each is opened, takes what is dropped on it and has its menu (UI-31, MED-05).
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

import { Icon, useText } from '@bieberkit/admin-antd';
import type { JSX } from 'react';
import { carry } from '../lib/drag.ts';
import type { Dragged } from '../lib/drag.ts';
import type { FolderRef } from '../lib/library.ts';
import { folderPlace } from '../lib/place.ts';
import type { Place } from '../lib/place.ts';
import { FolderMenu } from './FolderActions.tsx';
import type { FolderAction } from './FolderActions.tsx';
import styles from './media.module.css';
import { useDropTarget } from './useDropTarget.ts';

function Card(props: {
  readonly folder: FolderRef;
  readonly manages: boolean;
  readonly go: (place: Place) => void;
  readonly act: (action: FolderAction) => void;
  readonly move: (what: Dragged, to: readonly string[]) => void;
}): JSX.Element {
  const t = useText();
  const { folder, manages } = props;
  const target = useDropTarget({
    accepts: manages ? ['files', 'folder'] : [],
    path: folder.path,
    onDrop: (what) => props.move(what, folder.path),
  });
  return (
    <li className={target.over ? `${styles.card} ${styles.dropping}` : styles.card} {...target.handlers}>
      <button
        type="button"
        className={styles.place}
        aria-label={t('media.folder.open', { name: folder.name })}
        draggable={manages}
        onDragStart={(event) => carry(event.dataTransfer, { folder: folder.id })}
        onClick={() => props.go(folderPlace(folder.path))}
      >
        <Icon names={['folder']} size={20} />
        <span title={folder.name}>{folder.name}</span>
      </button>
      {manages ? <FolderMenu folder={folder} act={props.act} /> : null}
    </li>
  );
}

export function FolderCards(props: {
  readonly folders: readonly FolderRef[];
  readonly manages: boolean;
  readonly go: (place: Place) => void;
  readonly act: (action: FolderAction) => void;
  readonly move: (what: Dragged, to: readonly string[]) => void;
}): JSX.Element | null {
  const t = useText();
  if (props.folders.length === 0) return null;
  return (
    <ul className={styles.cards} aria-label={t('media.folder.inside')}>
      {props.folders.map((folder) => (
        <Card key={folder.id} {...props} folder={folder} />
      ))}
    </ul>
  );
}
