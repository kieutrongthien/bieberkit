/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/FileTiles.tsx
 * @description The files of the library as a grid: each a picture or the ending of its name, with its box of choice (UI-31).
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

import { StatusBadge, useLanguage, useText } from '@bieberkit/admin-antd';
import type { Selection } from '@bieberkit/admin-antd';
import { Checkbox } from 'antd';
import type { JSX } from 'react';
import { carry } from '../lib/drag.ts';
import { extensionOf } from '../lib/library.ts';
import type { LibraryFile } from '../lib/library.ts';
import { sizeText } from '../lib/rules.ts';
import styles from './media.module.css';

/** The picture of a file, or the ending of its name. It is decoration: the name of the file says what it is. */
export function Art(props: {
  readonly file: LibraryFile;
  readonly source: string | undefined;
  readonly className: string;
}): JSX.Element {
  return (
    <span className={props.className} aria-hidden="true">
      {props.source === undefined ? (
        extensionOf(props.file.filename)
      ) : (
        <img src={props.source} alt="" loading="lazy" draggable={false} />
      )}
    </span>
  );
}

export function FileTiles(props: {
  readonly files: readonly LibraryFile[];
  readonly thumbnails: ReadonlyMap<string, string>;
  readonly selection: Selection<LibraryFile> | undefined;
  readonly onOpen: (id: string) => void;
  /** The tiles can be dragged to a folder: for a person who may move files. */
  readonly movable: boolean;
}): JSX.Element {
  const t = useText();
  const { locale } = useLanguage();
  const { files, selection } = props;
  const chosen = new Set(selection?.keys);
  const choose = (id: string, on: boolean): void =>
    selection?.choose(
      files,
      files.map((file) => file.id).filter((other) => (other === id ? on : chosen.has(other))),
    );
  return (
    <ul className={styles.grid} aria-label={t('media.files')}>
      {files.map((file) => (
        <li
          key={file.id}
          className={chosen.has(file.id) ? `${styles.tile} ${styles.chosen}` : styles.tile}
          draggable={props.movable}
          // A tile that is one of the chosen takes the others with it.
          onDragStart={(event) => carry(event.dataTransfer, { files: chosen.has(file.id) ? [...chosen] : [file.id] })}
        >
          {selection === undefined ? null : (
            <Checkbox
              className={styles.pick}
              aria-label={t('media.choose', { name: file.filename })}
              checked={chosen.has(file.id)}
              onChange={(event) => choose(file.id, event.target.checked)}
            />
          )}
          <button
            type="button"
            className={styles.open}

            onClick={() => props.onOpen(file.id)}
          >
            <Art file={file} source={props.thumbnails.get(file.id)} className={styles.art} />
            <span className={styles.name} title={file.filename}>
              {file.filename}
            </span>
          </button>
          <div className={styles.meta}>
            <span>{sizeText(file.size, locale)}</span>
            {file.status === 'ready' ? null : (
              <StatusBadge tone={file.status === 'rejected' ? 'danger' : 'warning'}>
                {t(`media.status.${file.status}`)}
              </StatusBadge>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
