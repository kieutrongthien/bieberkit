/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/useMoves.ts
 * @description Moving what was dropped on a folder: files one call each, or one folder, with what is open kept open (UI-31, MED-05).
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
import { useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import type { Dragged } from '../lib/drag.ts';
import { folderPlace, trailAfterMove, trailOfPlace } from '../lib/place.ts';
import type { Place } from '../lib/place.ts';
import { useLibraryApi } from '../lib/useLibrary.ts';

export function useMoves(options: {
  readonly place: Place;
  readonly go: (place: Place) => void;
  /** The list of files is read again. */
  readonly changed: () => void;
}): (what: Dragged, to: readonly string[]) => Promise<void> {
  const t = useText();
  const api = useLibraryApi();
  const queries = useQueryClient();
  const { message } = App.useApp();
  return async (what, to) => {
    const target = to.at(-1) ?? null;
    try {
      if ('files' in what) {
        for (const id of what.files) await api.update(id, { folderId: target });
        void message.success(t('media.moved'));
      } else {
        await api.moveFolder(what.folder, target);
        void message.success(t('media.folder.moved'));
        const trail = trailOfPlace(options.place);
        const next = trailAfterMove(trail, what.folder, to);
        if (next !== trail) options.go(folderPlace(next));
      }
    } catch (error) {
      void message.error(error instanceof Error ? error.message : t('media.file.failed'));
    } finally {
      // Also after a refusal: what was moved before it stays moved.
      await queries.invalidateQueries({ queryKey: ['media', 'folders'] });
      options.changed();
    }
  };
}
