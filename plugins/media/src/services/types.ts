/**
 * BieberKit
 *
 * @file        plugins/media/src/services/types.ts
 * @description What the media service takes and gives.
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

import type { Readable } from 'node:stream';
import type { ByteRange } from '@bieberkit/storage';
import type { MediaSort } from './listing.ts';

export interface MediaLimits {
  readonly maxBytes: number;
  readonly allowedTypes: readonly string[];
  /** The bytes of `pending` and `ready` files that one tenant may hold. No quota when it is not given. */
  readonly quotaBytes?: number;
}

/** What the tenant of the request may send, and what it holds (MED-07). */
export interface MediaUsage {
  readonly maxBytes: number;
  readonly allowedTypes: readonly string[];
  /** `null` when the project sets no quota. */
  readonly quotaBytes: number | null;
  /** The bytes of the `pending` and `ready` files: what a quota counts. */
  readonly usedBytes: number;
}

export interface MediaView {
  /** The size of a picture as it is shown; `null` until its variants are made. */
  readonly width: number | null;
  readonly height: number | null;
  /** The copies that can be asked for by their width (SEO-08). */
  readonly variants: readonly { readonly width: number; readonly height: number }[];
  readonly id: string;
  readonly filename: string;
  readonly contentType: string;
  readonly kind: string;
  readonly size: number;
  readonly status: string;
  readonly visibility: string;
  readonly alt: string | null;
  readonly description: string | null;
  readonly folderId: string | null;
  readonly checksum: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface FolderView {
  readonly id: string;
  readonly name: string;
  readonly parentId: string | null;
  readonly depth: number;
  readonly createdAt: string;
}

export interface Page<T> {
  readonly data: T[];
  readonly meta: { readonly pageSize: number; readonly nextCursor: string | null; readonly total?: number };
}

export interface NewMedia {
  readonly filename: string;
  readonly contentType: string;
  readonly size: number;
  readonly visibility?: 'private' | 'public';
  readonly alt?: string;
  readonly description?: string;
  readonly folderId?: string;
}

export interface MediaChanges {
  readonly alt?: string | null;
  readonly description?: string | null;
  readonly folderId?: string | null;
}

export interface MediaQuery {
  /** `newest` first by default. */
  readonly sort?: MediaSort;
  /** Only the files that are in no folder. */
  readonly unfiled?: boolean;
  readonly q?: string;
  readonly kind?: string;
  readonly folderId?: string;
  readonly status?: string;
  readonly visibility?: string;
  readonly sizeMin?: number;
  readonly sizeMax?: number;
  readonly createdFrom?: string;
  readonly createdTo?: string;
  readonly pageSize?: unknown;
  readonly cursor?: string;
  readonly withTotal?: boolean;
}

export interface MediaService {
  limits(): Promise<MediaUsage>;
  create(input: NewMedia): Promise<MediaView>;
  get(id: string): Promise<MediaView>;
  list(query: MediaQuery): Promise<Page<MediaView>>;
  update(id: string, changes: MediaChanges): Promise<MediaView>;
  /** Removes the record now and its object after commit (MED-03). */
  remove(id: string): Promise<void>;
  uploadUrl(id: string): Promise<{
    readonly url: string;
    readonly method: string;
    readonly headers: Readonly<Record<string, string>>;
    readonly expiresAt: number;
  }>;
  confirm(id: string): Promise<{ readonly id: string; readonly status: string; readonly size: number }>;
  /** A URL to read a ready file: public, signed, or `contentUrl` on a disk that cannot sign (MED-02). */
  /** With `width`, the URL of that variant; a width that was not made is `MEDIA_VARIANT_NOT_FOUND`. */
  readUrl(
    id: string,
    contentUrl: string,
    width?: number,
  ): Promise<{ readonly url: string; readonly expiresAt: number | null }>;
  /**
   * Addresses of the thumbnails of the ready pictures of the tenant among `ids`, each its smallest copy or itself, so that a grid
   * of pictures is one call (UI-31). What is not such a picture is left out. `contentUrlOf` is for a disk that cannot sign.
   */
  thumbnails(
    ids: readonly string[],
    contentUrlOf: (id: string) => string,
  ): Promise<readonly { readonly id: string; readonly url: string; readonly expiresAt: number | null }[]>;
  /**
   * The bytes of a file, or of a variant of an image, for a disk that cannot sign. `range` is a `Range` header: the answer says
   * which part it holds, or `unsatisfiable` with an empty stream (S-07). A read is audited once, when it starts at the first byte,
   * so that a player that seeks does not write an entry for each seek.
   */
  content(
    id: string,
    width?: number,
    range?: string,
  ): Promise<{
    readonly stream: Readable;
    readonly contentType: string;
    readonly filename: string;
    readonly size: number;
    readonly range: ByteRange | 'unsatisfiable' | undefined;
  }>;
  folders(query: {
    readonly parentId?: string;
    readonly pageSize?: unknown;
    readonly cursor?: string;
  }): Promise<Page<FolderView>>;
  createFolder(input: { readonly name: string; readonly parentId?: string }): Promise<FolderView>;
  renameFolder(id: string, name: string): Promise<FolderView>;
  /** Puts the folder under another, or at the top with `null`, with a new name or the one that it has (MED-05). */
  moveFolder(id: string, parentId: string | null, name?: string): Promise<FolderView>;
  removeFolder(id: string): Promise<void>;
}
