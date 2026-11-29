/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/lib/useLibrary.ts
 * @description What the media screen reads with: the calls, the folders in a folder, and the file that is open (UI-31).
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

import { useAdminClient } from '@bieberkit/admin-antd';
import { useQueries, useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { useMemo } from 'react';
import { mediaApi } from './api.ts';
import type { MediaApi } from './api.ts';
import { libraryApi } from './library.ts';
import type { Folder, LibraryApi } from './library.ts';

export function useLibraryApi(): LibraryApi & Pick<MediaApi, 'uploadFile'> {
  const client = useAdminClient();
  return useMemo(() => {
    const files = mediaApi(client);
    return { ...libraryApi(client), uploadFile: (file, options) => files.uploadFile(file, options) };
  }, [client]);
}

export const foldersKey = (parentId: string | undefined): readonly string[] => ['media', 'folders', parentId ?? ''];

/** The names of the folders of a way: each is among the folders of the one before it. */
export function useFolderNames(trail: readonly string[]): readonly string[] {
  const api = useLibraryApi();
  const found = useQueries({
    queries: trail.map((_id, depth) => {
      const parent = depth === 0 ? undefined : trail[depth - 1];
      return { queryKey: foldersKey(parent), queryFn: () => api.folders(parent) };
    }),
  });
  return trail.map((id, depth) => found[depth]?.data?.find((folder) => folder.id === id)?.name ?? '…');
}

export function useFolders(parentId: string | undefined): UseQueryResult<readonly Folder[]> {
  const api = useLibraryApi();
  return useQuery({ queryKey: foldersKey(parentId), queryFn: () => api.folders(parentId) });
}
