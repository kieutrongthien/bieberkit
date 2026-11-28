/**
 * BieberKit
 *
 * @file        packages/transfer/src/adapters/xlsx/unpack.ts
 * @description Unpacks the zip of a file that someone sent, within a budget and only as far as its directory says (S-01).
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

import { crc32, inflateRawSync } from 'node:zlib';

const END = 0x06054b50;
const ENTRY = 0x02014b50;
const LOCAL = 0x04034b50;
/** The record of the end, and the longest comment that may follow it. */
const END_LENGTH = 22;
const END_REACH = END_LENGTH + 0xffff;
const STORED = 0;
const DEFLATED = 8;
export const MAX_PARTS = 1000;

export type Refusal = 'unreadable' | 'tooLarge';
export type Unpacked =
  | { readonly ok: true; readonly parts: ReadonlyMap<string, Uint8Array> }
  | { readonly ok: false; readonly refusal: Refusal };

interface Entry {
  readonly name: string;
  readonly method: number;
  readonly crc: number;
  readonly packed: number;
  readonly size: number;
  readonly at: number;
}

const refused = (refusal: Refusal): Unpacked => ({ ok: false, refusal });

function endOf(file: Buffer): number | undefined {
  for (let at = file.length - END_LENGTH; at >= 0 && at >= file.length - END_REACH; at -= 1)
    if (file.readUInt32LE(at) === END) return at;
  return undefined;
}

/** The directory of the zip. A part that is encrypted, or a zip of the large form, which no spreadsheet of this size is, is refused. */
function directoryOf(file: Buffer): Entry[] | undefined {
  const end = endOf(file);
  if (end === undefined) return undefined;
  const count = file.readUInt16LE(end + 10);
  let at = file.readUInt32LE(end + 16);
  if (count === 0 || count > MAX_PARTS) return undefined;
  const entries: Entry[] = [];
  for (let number = 0; number < count; number += 1) {
    if (at + 46 > file.length || file.readUInt32LE(at) !== ENTRY || (file.readUInt16LE(at + 8) & 1) !== 0)
      return undefined;
    const nameLength = file.readUInt16LE(at + 28);
    entries.push({
      name: file.toString('utf8', at + 46, at + 46 + nameLength),
      method: file.readUInt16LE(at + 10),
      crc: file.readUInt32LE(at + 16),
      packed: file.readUInt32LE(at + 20),
      size: file.readUInt32LE(at + 24),
      at: file.readUInt32LE(at + 42),
    });
    at += 46 + nameLength + file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32);
  }
  return entries;
}

/** The bytes of a part, only when they are what the directory says: as long, and with the same checksum. */
function contentOf(file: Buffer, entry: Entry): Buffer | undefined {
  if (entry.at + 30 > file.length || file.readUInt32LE(entry.at) !== LOCAL) return undefined;
  const start = entry.at + 30 + file.readUInt16LE(entry.at + 26) + file.readUInt16LE(entry.at + 28);
  if (start + entry.packed > file.length) return undefined;
  const packed = file.subarray(start, start + entry.packed);
  let content: Buffer;
  if (entry.method === STORED) content = packed;
  else if (entry.method === DEFLATED) {
    try {
      // It stops as soon as it makes more than the directory says, so that a small file cannot fill the memory.
      content = inflateRawSync(packed, { maxOutputLength: Math.max(entry.size, 1) });
    } catch {
      return undefined;
    }
  } else return undefined;
  return content.length === entry.size && crc32(content) === entry.crc ? content : undefined;
}

export function unpack(bytes: Uint8Array, maxBytes: number): Unpacked {
  const file = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entries = file.length < END_LENGTH ? undefined : directoryOf(file);
  if (entries === undefined) return refused('unreadable');
  // Counted from the directory before anything is unpacked. A stored part is as long as its packed bytes, whatever it says.
  let total = 0;
  for (const entry of entries) total += Math.max(entry.size, entry.method === STORED ? entry.packed : 0);
  if (total > maxBytes) return refused('tooLarge');
  const parts = new Map<string, Uint8Array>();
  for (const entry of entries) {
    const content = parts.has(entry.name) ? undefined : contentOf(file, entry);
    if (content === undefined) return refused('unreadable');
    parts.set(entry.name, content);
  }
  return { ok: true, parts };
}
