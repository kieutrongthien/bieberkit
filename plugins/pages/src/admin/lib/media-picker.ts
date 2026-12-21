/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/lib/media-picker.ts
 * @description The calls and rules of the picture picker of the editor: which files of the media library are offered, their thumbnails, and which address a page may keep.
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

import { listOf, queryOf } from '@bieberkit/admin-core';
import type { AdminClient } from '@bieberkit/admin-core';

/** The routes of the media plugin. The pages plugin does not depend on it: a project without it has no library to choose from. */
export const MEDIA_FILES = '/api/v1/media/media';

export const PICTURES_PER_PAGE = 12;

export interface Picture {
  readonly id: string;
  readonly filename: string;
  readonly alt: string;
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/**
 * A picture that a page may use: ready, and public, because the address of a private file ends and a page cannot keep it.
 */
export function readPicture(row: Record<string, unknown>): Picture | undefined {
  if (typeof row['id'] !== 'string') return undefined;
  if (row['kind'] !== 'image' || row['status'] !== 'ready' || row['visibility'] !== 'public') return undefined;
  return { id: row['id'], filename: text(row['filename']), alt: text(row['alt']) };
}

export function pictureQuery(search: string): Readonly<Record<string, string | number>> {
  const q = search.trim();
  return {
    kind: 'image',
    status: 'ready',
    visibility: 'public',
    pageSize: PICTURES_PER_PAGE,
    ...(q === '' ? {} : { q }),
  };
}

/** What the content format accepts as the address of an image: `https:`, or a path of the same site (CNT-03). */
export function usableAddress(address: string): boolean {
  return address.startsWith('https://') || (address.startsWith('/') && !address.startsWith('//'));
}

/** The small copies of the pictures, by id, to show in the list. */
export async function pictureThumbnails(
  client: Pick<AdminClient, 'request'>,
  ids: readonly string[],
): Promise<ReadonlyMap<string, string>> {
  if (ids.length === 0) return new Map();
  const found = listOf(
    await client.request('GET', `${MEDIA_FILES}/thumbnails${queryOf({ ids: ids.join(',') })}`),
    (row) => (typeof row['id'] === 'string' ? ([row['id'], text(row['url'])] as const) : undefined),
  ).rows;
  return new Map(found);
}

/** The address of the file itself, the one that a public file keeps. */
export async function pictureAddress(client: Pick<AdminClient, 'request'>, id: string): Promise<string> {
  const answer = await client.request('GET', `${MEDIA_FILES}/${encodeURIComponent(id)}/url`);
  return typeof answer === 'object' && answer !== null && 'url' in answer ? text(answer.url) : '';
}
