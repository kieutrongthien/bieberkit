/**
 * BieberKit
 *
 * @file        packages/storage/src/adapters/flydrive/local.ts
 * @description The local disk as its own bucket: URLs that it signs, and the handler that takes and gives the bytes at them (S-01, S-04, S-05, S-06, ADR 0044).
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

import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { constants, copyFile, link, mkdir, stat, unlink } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { ruleFor } from '../../content.ts';
import type { ResolvedPolicy } from '../../content.ts';
import { checkPath, storageError, StorageError } from '../../contract.ts';
import { attachmentOf } from '../../disposition.ts';
import type { Disk } from '../../contract.ts';

export interface LocalUrlOptions {
  /** A secret of the project, such as `APP_KEY`. The key that signs is derived from it. */
  readonly secret: string;
  /** Where the handler is mounted, such as `/api/v1/_storage`. The URLs are paths below it, of the same origin as the API. */
  readonly prefix: string;
  readonly now?: () => number;
}

/** What a signature covers. Anything of it that is changed makes the URL refused. */
interface Grant {
  readonly method: 'GET' | 'PUT';
  readonly key: string;
  readonly expires: number;
  readonly type: string;
  readonly size: string;
  readonly download: string;
}

/** The pictures that are shown where they are. Anything else is a download: it must never run as a page of this site. */
const INLINE = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif']);
const PUBLIC_SECONDS = 300;

function signerOf(secret: string): (grant: Grant) => string {
  // The purpose is part of the key, so that nothing else that the secret signs is a URL of the storage.
  const key = createHmac('sha256', secret).update('bk-storage-url').digest();
  return (grant) =>
    createHmac('sha256', key)
      .update(JSON.stringify([grant.method, grant.key, grant.expires, grant.type, grant.size, grant.download]))
      .digest('base64url');
}

const mediaType = (value: string | null): string => value?.split(';')[0]?.trim().toLowerCase() ?? '';

const encodeKey = (key: string): string => key.split('/').map(encodeURIComponent).join('/');

/** The disk with URLs of its own: it signs as a bucket does, and its public files have an address. */
export function signingDisk(disk: Disk, options: LocalUrlOptions): Disk {
  const sign = signerOf(options.secret);
  const now = options.now ?? Date.now;
  const urlOf = (grant: Omit<Grant, 'expires'>, ttlMs: number): string => {
    const expires = now() + ttlMs;
    const query = new URLSearchParams({
      exp: String(expires),
      ...(grant.type === '' ? {} : { type: grant.type }),
      ...(grant.size === '' ? {} : { size: grant.size }),
      ...(grant.download === '' ? {} : { download: grant.download }),
      sig: sign({ ...grant, expires }),
    });
    return `${options.prefix}/${encodeKey(grant.key)}?${query.toString()}`;
  };
  return {
    ...disk,
    signing: true,
    publicUrl: async (key) => (key.startsWith('public/') ? `${options.prefix}/${encodeKey(key)}` : undefined),
    signedUrl: async (key, { ttlMs, download }) =>
      urlOf({ method: 'GET', key, type: '', size: '', download: download ?? '' }, ttlMs),
    signedUploadUrl: async (key, { ttlMs, contentType, size }) => ({
      url: urlOf({ method: 'PUT', key, type: contentType, size: String(size), download: '' }, ttlMs),
      headers: { 'content-type': contentType },
    }),
  };
}

const refused = (): never => {
  throw storageError(
    'STORAGE_URL_INVALID',
    403,
    'This address is not signed for what it asks, or it has expired.',
    'Ask the API for a new URL.',
  );
};

const missing = (): never => {
  throw storageError('STORAGE_NOT_FOUND', 404, 'There is no file at this address.', 'Check the address.');
};

/** The key of the object that a path below the prefix names: `private/…` or `public/…`, and nothing else of the folder. */
function keyOfPath(path: string): string {
  let key: string;
  try {
    const segments = path.split('/').map(decodeURIComponent);
    // A slash that was hidden in a segment would be another folder.
    if (segments.some((segment) => segment.includes('/') || segment.includes('\\'))) return missing();
    key = segments.join('/');
  } catch {
    return missing();
  }
  const slash = key.indexOf('/');
  const area = key.slice(0, slash);
  if (area !== 'private' && area !== 'public') return missing();
  try {
    checkPath(key.slice(slash + 1));
  } catch {
    return missing();
  }
  return key;
}

const exists = async (file: string): Promise<boolean> =>
  stat(file).then(
    (found) => found.isFile(),
    () => false,
  );

const written = (): never => {
  throw storageError(
    'STORAGE_ALREADY_UPLOADED',
    409,
    'A file was sent to this address already.',
    'Make a new record and a new URL for another file.',
  );
};

/** Puts the finished file at its place, and fails when something is there: two uploads cannot both win. */
async function place(from: string, to: string): Promise<void> {
  await mkdir(dirname(to), { recursive: true });
  try {
    await link(from, to);
  } catch (error) {
    const code: unknown = Reflect.get(Object(error), 'code');
    if (code === 'EEXIST') written();
    // A file system without hard links.
    await copyFile(from, to, constants.COPYFILE_EXCL).catch((copied: unknown) => {
      if (Reflect.get(Object(copied), 'code') === 'EEXIST') written();
      throw copied;
    });
  }
}

/** Writes the body, which must be of exactly the signed size, without holding it in memory. */
async function receive(
  root: string,
  key: string,
  body: ReadableStream<Uint8Array> | null,
  size: number,
): Promise<void> {
  const area = key.slice(key.indexOf('/') + 1);
  // A URL writes once. Where the file went after it was confirmed counts too: a new private copy would be read in its place.
  for (const held of ['private', 'public']) if (await exists(join(root, held, area))) written();
  const wrong = (): StorageError =>
    storageError(
      'STORAGE_SIZE_MISMATCH',
      400,
      'The file is not of the size that was signed.',
      `Send ${String(size)} bytes.`,
    );
  const part = join(root, '.uploads', randomUUID());
  await mkdir(dirname(part), { recursive: true });
  let length = 0;
  const count = new Transform({
    transform(chunk: Uint8Array, _encoding, done) {
      length += chunk.length;
      done(length > size ? wrong() : null, chunk);
    },
  });
  try {
    const source = body === null ? Readable.from([]) : Readable.fromWeb(body as Parameters<typeof Readable.fromWeb>[0]);
    await pipeline(source, count, createWriteStream(part, { flags: 'wx' }));
    if (length !== size) throw wrong();
    await place(part, join(root, key));
  } finally {
    await unlink(part).catch(() => undefined);
  }
}

/**
 * The bytes that a `Range` header asks for, as `[first, last]` of a file of `size` bytes. Only a single range of the unit `bytes`
 * is honored: a header that cannot be read, another unit and several ranges give `undefined`, which is the whole file (RFC 9110,
 * 14.2). A range that no byte of the file is in is `unsatisfiable`, answered with 416.
 */
function rangeOf(header: string | null, size: number): readonly [number, number] | 'unsatisfiable' | undefined {
  const match = header === null ? null : /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (match === null) return undefined;
  const [, from = '', to = ''] = match;
  if (from === '' && to === '') return undefined;
  if (from === '') {
    // A suffix: the last bytes. One longer than the file is the whole file.
    const length = Number(to);
    return length === 0 || size === 0 ? 'unsatisfiable' : [Math.max(0, size - length), size - 1];
  }
  const first = Number(from);
  const last = to === '' ? size - 1 : Math.min(Number(to), size - 1);
  if (to !== '' && Number(to) < first) return undefined;
  return first >= size ? 'unsatisfiable' : [first, last];
}

const problem = (error: StorageError): Response =>
  new Response(
    JSON.stringify({
      type: `urn:bieberkit:error:${error.code}`,
      status: error.status,
      code: error.code,
      detail: error.message,
      fix: error.fix,
    }),
    { status: error.status, headers: { 'content-type': 'application/problem+json', 'cache-control': 'no-store' } },
  );

/**
 * What answers below the prefix: `PUT` and `GET` of a signed URL, and `GET` of a public file. It needs no session: the signature,
 * which only the server makes after it checked a permission, says what may be done.
 */
export function localHandler(
  input: LocalUrlOptions & { readonly root: string; readonly policy: ResolvedPolicy },
): (request: Request) => Promise<Response> {
  const sign = signerOf(input.secret);
  const now = input.now ?? Date.now;

  const check = (method: Grant['method'], key: string, query: URLSearchParams): Grant => {
    const grant: Grant = {
      method,
      key,
      expires: Number(query.get('exp') ?? Number.NaN),
      type: query.get('type') ?? '',
      size: query.get('size') ?? '',
      download: query.get('download') ?? '',
    };
    const given = Buffer.from(query.get('sig') ?? '');
    const ours = Buffer.from(sign(grant));
    if (given.length !== ours.length || !timingSafeEqual(given, ours)) return refused();
    return Number.isFinite(grant.expires) && grant.expires > now() ? grant : refused();
  };

  const typeOf = (key: string): string => {
    try {
      return ruleFor(input.policy, key).contentType;
    } catch {
      return 'application/octet-stream';
    }
  };

  const read = async (method: string, key: string, query: URLSearchParams, headers: Headers): Promise<Response> => {
    const open = key.startsWith('public/') && !query.has('sig');
    const download = open ? '' : check('GET', key, query).download;
    const file = join(input.root, key);
    const found = await stat(file).catch(() => undefined);
    if (found === undefined || !found.isFile()) return missing();
    const type = typeOf(key);
    const disposition = download !== '' ? attachmentOf(download) : INLINE.has(type) ? 'inline' : 'attachment';
    // A Range is honored for a GET and a HEAD, unless the request waits on a validator that this file does not have (RFC 9110, 13.1.5).
    const part = headers.has('if-range') ? undefined : rangeOf(headers.get('range'), found.size);
    const common: Record<string, string> = {
      'content-type': type,
      'content-disposition': disposition,
      'x-content-type-options': 'nosniff',
      'content-security-policy': "sandbox; default-src 'none'",
      'cache-control': open ? `public, max-age=${String(PUBLIC_SECONDS)}` : 'private, no-store',
      'accept-ranges': 'bytes',
    };
    if (part === 'unsatisfiable') {
      return new Response(null, {
        status: 416,
        headers: { ...common, 'content-range': `bytes */${String(found.size)}` },
      });
    }
    const start = part?.[0] ?? 0;
    const end = part?.[1] ?? found.size - 1;
    const body =
      method === 'HEAD'
        ? null
        : (Readable.toWeb(
            createReadStream(file, part === undefined ? {} : { start, end }),
          ) as ReadableStream<Uint8Array>);
    return new Response(body, {
      status: part === undefined ? 200 : 206,
      headers: {
        ...common,
        'content-length': String(part === undefined ? found.size : end - start + 1),
        ...(part === undefined
          ? {}
          : { 'content-range': `bytes ${String(start)}-${String(end)}/${String(found.size)}` }),
      },
    });
  };

  const write = async (request: Request, key: string, query: URLSearchParams): Promise<Response> => {
    const grant = check('PUT', key, query);
    if (!key.startsWith('private/')) return refused();
    // The type without its parameters: a text type is signed with a character set, which a client may write its own way.
    if (mediaType(request.headers.get('content-type')) !== mediaType(grant.type)) {
      throw storageError(
        'STORAGE_TYPE_NOT_ALLOWED',
        415,
        `The URL was signed for ${grant.type}.`,
        'Send the headers that came with the URL.',
      );
    }
    await receive(input.root, key, request.body, Number(grant.size));
    return new Response(null, { status: 200 });
  };

  return async (request) => {
    try {
      const url = new URL(request.url);
      if (!url.pathname.startsWith(`${input.prefix}/`)) return missing();
      const key = keyOfPath(url.pathname.slice(input.prefix.length + 1));
      if (request.method === 'PUT') return await write(request, key, url.searchParams);
      if (request.method === 'GET' || request.method === 'HEAD')
        return await read(request.method, key, url.searchParams, request.headers);
      return refused();
    } catch (error) {
      if (error instanceof StorageError) return problem(error);
      throw error;
    }
  };
}
