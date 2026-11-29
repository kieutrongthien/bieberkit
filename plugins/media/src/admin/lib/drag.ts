/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/lib/drag.ts
 * @description What is dragged over the library: files of the library or one of its folders, which are moved where they are dropped, or files of the computer, which are uploaded (UI-31).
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

const FILES_TYPE = 'application/x-bk-media-files';
const FOLDER_TYPE = 'application/x-bk-media-folder';

export type Dragged = { readonly files: readonly string[] } | { readonly folder: string };

/** The part of a `DataTransfer` that is used here. */
export interface Transfer {
  readonly types: readonly string[];
  getData(type: string): string;
  setData(type: string, value: string): void;
}

export function carry(transfer: Pick<Transfer, 'setData'>, what: Dragged): void {
  if ('files' in what) transfer.setData(FILES_TYPE, JSON.stringify(what.files));
  else transfer.setData(FOLDER_TYPE, what.folder);
}

/** What is over a target. A browser gives only the types until the drop. */
export function kindOfDrag(types: readonly string[]): 'files' | 'folder' | 'upload' | undefined {
  if (types.includes(FILES_TYPE)) return 'files';
  if (types.includes(FOLDER_TYPE)) return 'folder';
  return types.includes('Files') ? 'upload' : undefined;
}

/** What was dropped of the library, or nothing for anything else. */
export function dragged(transfer: Pick<Transfer, 'getData'>): Dragged | undefined {
  const folder = transfer.getData(FOLDER_TYPE);
  if (folder !== '') return { folder };
  try {
    const ids: unknown = JSON.parse(transfer.getData(FILES_TYPE));
    if (Array.isArray(ids) && ids.length > 0 && ids.every((id) => typeof id === 'string')) return { files: ids };
  } catch {
    // What another page drags is no list of ids.
  }
  return undefined;
}

/** Whether `what` may go to the folder that the ids of `path` lead to. A folder goes nowhere inside itself. */
export const droppable = (what: Dragged, path: readonly string[]): boolean =>
  'files' in what || !path.includes(what.folder);
