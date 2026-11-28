/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/FileDrop.tsx
 * @description An area that takes files: dropped on it, or chosen with a file input that a keyboard reaches (UI-38, UI-40).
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

import { useState } from 'react';
import type { DragEvent, JSX, ReactNode } from 'react';
import { Icon } from './icons.tsx';

export function FileDrop(props: {
  /** What the area says, such as "Drop a file here, or choose one". */
  readonly label: string;
  /** The words of the button, which also name the input for a screen reader. */
  readonly choose: string;
  /** The types that the choice offers, as `accept` of a file input. A dropped file is not held to it: the screen checks it. */
  readonly accept?: string;
  readonly multiple?: boolean;
  /** The limits in words. */
  readonly hint?: ReactNode;
  readonly onFiles: (files: readonly File[]) => void;
}): JSX.Element {
  const [over, setOver] = useState(false);
  const take = (list: FileList | null): void => {
    const files = [...(list ?? [])];
    if (files.length > 0) props.onFiles(props.multiple === true ? files : files.slice(0, 1));
  };
  const drop = (event: DragEvent): void => {
    event.preventDefault();
    setOver(false);
    take(event.dataTransfer.files);
  };
  return (
    <label
      className={over ? 'bk-file-drop bk-file-drop-over' : 'bk-file-drop'}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      <Icon names={['upload']} size={24} />
      <span>{props.label}</span>
      {props.hint === undefined ? null : <small>{props.hint}</small>}
      {/* What is seen. The input under it is what a keyboard and a screen reader reach. */}
      <span className="bk-file-pick" aria-hidden="true">
        {props.choose}
      </span>
      <input
        type="file"
        aria-label={props.choose}
        {...(props.accept === undefined ? {} : { accept: props.accept })}
        multiple={props.multiple === true}
        onChange={(event) => {
          take(event.target.files);
          // The same file may be chosen again after it was fixed.
          event.target.value = '';
        }}
      />
    </label>
  );
}
