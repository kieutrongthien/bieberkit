/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/FolderTree.tsx
 * @description The folders as a tree at the side of the library: every file, the files in no folder, and each folder with its branch, which opens where it is. A folder takes what is dropped on it (UI-31, MED-05).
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
import { Button, Skeleton } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { carry } from '../lib/drag.ts';
import type { Dragged } from '../lib/drag.ts';
import type { Folder, FolderRef } from '../lib/library.ts';
import { ALL, folderPlace, trailOfPlace, UNFILED } from '../lib/place.ts';
import type { Place } from '../lib/place.ts';
import { useFolders } from '../lib/useLibrary.ts';
import { FolderMenu } from './FolderActions.tsx';
import type { FolderAction } from './FolderActions.tsx';
import styles from './media.module.css';
import { useDropTarget } from './useDropTarget.ts';

/** The deepest a folder may be (MED-05): one at this depth holds no folder. */
const DEEPEST = 8;

interface Shared {
  readonly place: Place;
  readonly manages: boolean;
  readonly go: (place: Place) => void;
  readonly act: (action: FolderAction) => void;
  readonly move: (what: Dragged, to: readonly string[]) => void;
  readonly isOpen: (id: string) => boolean;
  readonly toggle: (id: string) => void;
}

const dropClass = (over: boolean): string | undefined => (over ? `${styles.node} ${styles.dropping}` : styles.node);

function Node(props: { readonly folder: FolderRef; readonly shared: Shared }): JSX.Element {
  const t = useText();
  const { folder, shared } = props;
  const open = shared.isOpen(folder.id);
  const current = trailOfPlace(shared.place).at(-1) === folder.id;
  const target = useDropTarget({
    accepts: shared.manages ? ['files', 'folder'] : [],
    path: folder.path,
    onDrop: (what) => shared.move(what, folder.path),
  });
  return (
    <li>
      <div className={dropClass(target.over)} {...target.handlers}>
        {folder.path.length < DEEPEST ? (
          <Button
            type="text"
            size="small"
            className={open ? `${styles.twist} ${styles.twisted}` : styles.twist}
            icon={<Icon names={['chevron']} size={14} />}
            aria-expanded={open}
            aria-label={t(open ? 'media.folder.collapse' : 'media.folder.expand', { name: folder.name })}
            onClick={() => shared.toggle(folder.id)}
          />
        ) : (
          <span className={styles.twist} />
        )}
        <button
          type="button"
          className={styles.place}
          aria-current={current ? 'page' : undefined}
          draggable={shared.manages}
          onDragStart={(event) => carry(event.dataTransfer, { folder: folder.id })}
          onClick={() => shared.go(folderPlace(folder.path))}
        >
          <Icon names={['folder']} size={16} />
          <span>{folder.name}</span>
        </button>
        {shared.manages ? <FolderMenu folder={folder} act={shared.act} /> : null}
      </div>
      {open ? <Branch parent={folder.path} shared={shared} /> : null}
    </li>
  );
}

function Branch(props: { readonly parent: readonly string[]; readonly shared: Shared }): JSX.Element {
  const t = useText();
  const { parent, shared } = props;
  const children = useFolders(parent.at(-1));
  const folders: readonly Folder[] = children.data ?? [];
  if (children.isPending) return <Skeleton active title={false} paragraph={{ rows: 2 }} />;
  return (
    <ul className={styles.branch}>
      {folders.map((folder) => (
        <Node key={folder.id} folder={{ ...folder, path: [...parent, folder.id] }} shared={shared} />
      ))}
      {folders.length === 0 && parent.length > 0 ? <li className={styles.hollow}>{t('media.folder.none')}</li> : null}
    </ul>
  );
}

/** Every file, or the files in no folder. */
function Fixed(props: {
  readonly place: Place;
  readonly label: string;
  readonly icon: string;
  readonly shared: Shared;
  readonly accepts: 'files' | 'folder';
}): JSX.Element {
  const { shared } = props;
  const target = useDropTarget({
    accepts: shared.manages ? [props.accepts] : [],
    path: [],
    onDrop: (what) => shared.move(what, []),
  });
  return (
    <li>
      <div className={dropClass(target.over)} {...target.handlers}>
        <span className={styles.twist} />
        <button
          type="button"
          className={styles.place}
          aria-current={shared.place.kind === props.place.kind ? 'page' : undefined}
          onClick={() => shared.go(props.place)}
        >
          <Icon names={[props.icon]} size={16} />
          <span>{props.label}</span>
        </button>
      </div>
    </li>
  );
}

export function FolderTree(props: Omit<Shared, 'isOpen' | 'toggle'>): JSX.Element {
  const t = useText();
  // What the person opened or closed. A branch that leads to the folder that is open is open until it is closed.
  const [chosen, setChosen] = useState<ReadonlyMap<string, boolean>>(new Map());
  const leading = new Set(trailOfPlace(props.place).slice(0, -1));
  const isOpen = (id: string): boolean => chosen.get(id) ?? leading.has(id);
  const shared: Shared = {
    ...props,
    isOpen,
    toggle: (id) => setChosen((held) => new Map(held).set(id, !isOpen(id))),
  };
  return (
    <nav aria-label={t('media.folders.title')} className={styles.tree}>
      <ul className={styles.branch}>
        {/* A folder that is dropped here goes to the top. */}
        <Fixed place={ALL} label={t('media.folder.all')} icon="media" shared={shared} accepts="folder" />
        {/* Files that are dropped here leave their folder. */}
        <Fixed place={UNFILED} label={t('media.folder.unfiled')} icon="inbox" shared={shared} accepts="files" />
      </ul>
      <Branch parent={[]} shared={shared} />
    </nav>
  );
}
