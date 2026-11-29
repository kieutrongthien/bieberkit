/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/lib/library.ts
 * @description The calls and rules of the media screen: files, folders, the limits, and what is refused before it is sent (UI-31, MED-01 to MED-07).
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

const BASE = '/api/v1/media';
export const FILES: string = `${BASE}/media`;
export const KINDS: readonly string[] = ['image', 'video', 'audio', 'document', 'other'];
export const STATUSES: readonly string[] = ['pending', 'ready', 'rejected'];
export const VISIBILITIES: readonly string[] = ['private', 'public'];

export interface LibraryFile {
  readonly id: string;
  readonly filename: string;
  readonly contentType: string;
  readonly kind: string;
  readonly size: number;
  readonly status: string;
  readonly visibility: string;
  readonly alt: string;
  readonly description: string;
  readonly folderId: string | null;
  readonly checksum: string;
  readonly createdAt: string;
}

export interface Folder {
  readonly id: string;
  readonly name: string;
}

/** A folder as a screen knows it: with the ids that lead to it, its own the last. */
export interface FolderRef extends Folder {
  readonly path: readonly string[];
}

/** What may be sent, and what the tenant holds (MED-07). */
export interface Usage {
  readonly maxBytes: number;
  readonly allowedTypes: readonly string[];
  readonly quotaBytes: number | null;
  readonly usedBytes: number;
}

export interface FileChanges {
  readonly alt?: string | null;
  readonly description?: string | null;
  readonly folderId?: string | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const count = (value: unknown): number => (typeof value === 'number' ? value : 0);
const dataOf = (body: unknown): Record<string, unknown> =>
  isRecord(body) && isRecord(body['data']) ? body['data'] : {};

export function readItem(row: Record<string, unknown>): LibraryFile | undefined {
  if (typeof row['id'] !== 'string') return undefined;
  return {
    id: row['id'],
    filename: text(row['filename']),
    contentType: text(row['contentType']),
    kind: text(row['kind']),
    size: count(row['size']),
    status: text(row['status']),
    visibility: text(row['visibility']),
    alt: text(row['alt']),
    description: text(row['description']),
    folderId: typeof row['folderId'] === 'string' ? row['folderId'] : null,
    checksum: text(row['checksum']),
    createdAt: text(row['createdAt']),
  };
}

const readFolder = (row: Record<string, unknown>): Folder | undefined =>
  typeof row['id'] === 'string' ? { id: row['id'], name: text(row['name']) } : undefined;

export function readUsage(body: unknown): Usage {
  const data = dataOf(body);
  return {
    maxBytes: count(data['maxBytes']),
    allowedTypes: Array.isArray(data['allowedTypes']) ? data['allowedTypes'].map(text) : [],
    quotaBytes: typeof data['quotaBytes'] === 'number' ? data['quotaBytes'] : null,
    usedBytes: count(data['usedBytes']),
  };
}

/** The names that people know the common types by. */
const TYPE_NAMES: Readonly<Record<string, string>> = {
  'image/jpeg': 'JPG',
  'image/png': 'PNG',
  'image/gif': 'GIF',
  'image/webp': 'WebP',
  'image/avif': 'AVIF',
  'application/pdf': 'PDF',
  'text/plain': 'TXT',
  'text/csv': 'CSV',
  'video/mp4': 'MP4',
  'audio/mpeg': 'MP3',
  'application/zip': 'ZIP',
  'application/msword': 'Word',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
  'application/vnd.ms-excel': 'Excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel',
  'application/vnd.ms-powerpoint': 'PowerPoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PowerPoint',
};

/** The types in one short line. A type without a name here is written as it is. */
export const typeNames = (types: readonly string[]): string =>
  [...new Set(types.map((type) => TYPE_NAMES[type] ?? type))].join(', ');

export function uploadProblem(
  usage: Usage,
  file: { readonly size: number; readonly type: string },
): 'empty' | 'type' | 'size' | 'quota' | undefined {
  if (file.size <= 0) return 'empty';
  // A browser gives no type for a file that it does not know. The server sees the bytes, so it decides then.
  if (file.type !== '' && !usage.allowedTypes.includes(file.type)) return 'type';
  if (file.size > usage.maxBytes) return 'size';
  return usage.quotaBytes !== null && usage.usedBytes + file.size > usage.quotaBytes ? 'quota' : undefined;
}

/** What stands on the tile of a file that is no picture: the ending of its name, at most four letters, or `FILE`. */
export function extensionOf(filename: string): string {
  const at = filename.lastIndexOf('.');
  const ending = at < 0 ? '' : filename.slice(at + 1, at + 5);
  return ending === '' ? 'FILE' : ending.toUpperCase();
}

export interface LibraryApi {
  limits(): Promise<Usage>;
  get(id: string): Promise<LibraryFile | undefined>;
  /** The folders in a folder, or those at the top. */
  folders(parentId?: string): Promise<readonly Folder[]>;
  createFolder(name: string, parentId?: string): Promise<void>;
  renameFolder(id: string, name: string): Promise<void>;
  /** `null` is the top. */
  moveFolder(id: string, parentId: string | null): Promise<void>;
  removeFolder(id: string): Promise<void>;
  update(id: string, changes: FileChanges): Promise<void>;
  remove(id: string): Promise<void>;
  /** An address that gives the file for a while. */
  address(id: string): Promise<string>;
  /** The addresses of the thumbnails of these pictures, in one call, by id. */
  thumbnails(ids: readonly string[]): Promise<ReadonlyMap<string, string>>;
}

const file = (id: string): string => `${FILES}/${encodeURIComponent(id)}`;
const folder = (id: string): string => `${BASE}/folders/${encodeURIComponent(id)}`;

export function libraryApi(client: Pick<AdminClient, 'request'>): LibraryApi {
  return {
    async limits() {
      return readUsage(await client.request('GET', `${BASE}/limits`));
    },
    async get(id) {
      return readItem(dataOf(await client.request('GET', file(id))));
    },
    async folders(parentId) {
      const found: Folder[] = [];
      let cursor: string | undefined;
      do {
        const page = listOf(
          await client.request('GET', `${BASE}/folders${queryOf({ parentId, pageSize: 100, cursor })}`),
          readFolder,
        );
        found.push(...page.rows);
        cursor = page.nextCursor;
      } while (cursor !== undefined);
      return found;
    },
    async createFolder(name, parentId) {
      await client.request('POST', `${BASE}/folders`, {
        body: { name, ...(parentId === undefined ? {} : { parentId }) },
      });
    },
    async renameFolder(id, name) {
      await client.request('PATCH', folder(id), { body: { name } });
    },
    async moveFolder(id, parentId) {
      await client.request('PATCH', folder(id), { body: { parentId } });
    },
    async removeFolder(id) {
      await client.request('DELETE', folder(id));
    },
    async update(id, changes) {
      await client.request('PATCH', file(id), { body: changes });
    },
    async remove(id) {
      await client.request('DELETE', file(id));
    },
    async thumbnails(ids) {
      if (ids.length === 0) return new Map();
      const found = listOf(
        await client.request('GET', `${FILES}/thumbnails${queryOf({ ids: ids.join(',') })}`),
        (row) => (typeof row['id'] === 'string' ? ([row['id'], text(row['url'])] as const) : undefined),
      ).rows;
      return new Map(found);
    },
    async address(id) {
      const answer = await client.request('GET', `${file(id)}/url`);
      return text(isRecord(answer) ? answer['url'] : undefined);
    },
  };
}
