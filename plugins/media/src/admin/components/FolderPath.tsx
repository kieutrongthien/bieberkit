/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/FolderPath.tsx
 * @description The way to the place that is open, above its files: each folder of it is a button and takes what is dropped on it, and the folder that is open has its menu (UI-31).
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

import { useText } from '@bieberkit/admin-antd';
import type { JSX } from 'react';
import type { Dragged } from '../lib/drag.ts';
import { ALL, folderPlace, trailOfPlace } from '../lib/place.ts';
import type { Place } from '../lib/place.ts';
import { FolderMenu } from './FolderActions.tsx';
import type { FolderAction } from './FolderActions.tsx';
import styles from './media.module.css';
import { useDropTarget } from './useDropTarget.ts';

function Step(props: {
  readonly label: string;
  readonly current: boolean;
  readonly path: readonly string[];
  readonly accepts: readonly ('files' | 'folder')[];
  readonly onOpen: () => void;
  readonly move: (what: Dragged, to: readonly string[]) => void;
}): JSX.Element {
  const target = useDropTarget({
    accepts: props.accepts,
    path: props.path,
    onDrop: (what) => props.move(what, props.path),
  });
  return (
    <button
      type="button"
      className={target.over ? `${styles.step} ${styles.dropping}` : styles.step}
      aria-current={props.current ? 'page' : undefined}
      onClick={props.onOpen}
      {...target.handlers}
    >
      {props.label}
    </button>
  );
}

export function FolderPath(props: {
  readonly place: Place;
  /** The names of the folders of the way. */
  readonly names: readonly string[];
  readonly manages: boolean;
  readonly go: (place: Place) => void;
  readonly act: (action: FolderAction) => void;
  readonly move: (what: Dragged, to: readonly string[]) => void;
}): JSX.Element {
  const t = useText();
  const { place, names, manages } = props;
  const trail = trailOfPlace(place);
  const last = trail.at(-1);
  return (
    <nav aria-label={t('media.folder.where')} className={styles.way}>
      <ol>
        <li>
          <Step
            label={t('media.folder.all')}
            current={place.kind === 'all'}
            path={[]}
            accepts={manages ? ['folder'] : []}
            onOpen={() => props.go(ALL)}
            move={props.move}
          />
        </li>
        {place.kind === 'unfiled' ? (
          <li aria-current="page">{t('media.folder.unfiled')}</li>
        ) : (
          trail.map((id, depth) => (
            <li key={id}>
              <Step
                label={names[depth] ?? '…'}
                current={depth === trail.length - 1}
                path={trail.slice(0, depth + 1)}
                accepts={manages ? ['files', 'folder'] : []}
                onOpen={() => props.go(folderPlace(trail.slice(0, depth + 1)))}
                move={props.move}
              />
            </li>
          ))
        )}
      </ol>
      {manages && last !== undefined ? (
        <FolderMenu folder={{ id: last, name: names.at(-1) ?? '…', path: trail }} act={props.act} />
      ) : null}
    </nav>
  );
}
