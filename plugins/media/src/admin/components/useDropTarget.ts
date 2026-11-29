/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/useDropTarget.ts
 * @description A place that takes what is dragged over the library: files of the library or one of its folders, which are moved there (UI-31).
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
import type { DragEvent } from 'react';
import { dragged, droppable, kindOfDrag } from '../lib/drag.ts';
import type { Dragged } from '../lib/drag.ts';

export interface DropTarget {
  readonly over: boolean;
  readonly handlers: {
    readonly onDragOver: (event: DragEvent) => void;
    readonly onDragLeave: (event: DragEvent) => void;
    readonly onDrop: (event: DragEvent) => void;
  };
}

export function useDropTarget(options: {
  /** What the place takes. Nothing for a person who may not move. */
  readonly accepts: readonly ('files' | 'folder')[];
  /** The ids that lead to the folder of the place, so that a folder is not put into itself. */
  readonly path: readonly string[];
  readonly onDrop: (what: Dragged) => void;
}): DropTarget {
  const [over, setOver] = useState(false);
  const taken = (event: DragEvent): boolean => {
    const kind = kindOfDrag(event.dataTransfer.types);
    return kind !== undefined && kind !== 'upload' && options.accepts.includes(kind);
  };
  return {
    over,
    handlers: {
      onDragOver: (event) => {
        if (!taken(event)) return;
        event.preventDefault();
        setOver(true);
      },
      onDragLeave: (event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) setOver(false);
      },
      onDrop: (event) => {
        setOver(false);
        if (!taken(event)) return;
        event.preventDefault();
        event.stopPropagation();
        const what = dragged(event.dataTransfer);
        if (what !== undefined && droppable(what, options.path)) options.onDrop(what);
      },
    },
  };
}
