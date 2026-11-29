/**
 * BieberKit
 *
 * @file        plugins/media/src/services/folder-move.ts
 * @description Moving a folder, with a new name or not: the checks that keep the folders a tree of at most eight levels, under a lock that makes two moves wait for each other (MED-05).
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

import type { Database } from '@bieberkit/data/orm';
import { LockMode } from '@mikro-orm/core';
import { fail } from './errors.ts';
import { classOf, read } from './records.ts';
import type { EntityManager, Row } from './records.ts';
import { Folder, MAX_DEPTH } from '../entities/folder.ts';

const NIL = '00000000-0000-0000-0000-000000000000';

/** What a move found, to be written and recorded by the service. */
export interface Moved {
  readonly row: Row;
  /** Where the folder was, `null` for the top. */
  readonly from: string | null;
}

/**
 * Puts the folder `id` under `parentId`, or at the top with `null`, and gives every folder under it its new depth. It never makes a
 * ring: the folders of the tenant are locked first, so a second move reads them as the first one left them. SQLite lets one
 * transaction write at a time and has no such lock. `nameFree` says whether the name is free where the folder goes.
 */
export async function moveRows(
  em: EntityManager,
  dialect: Database['dialect'],
  id: string,
  parentId: string | null,
  name: string | undefined,
  nameFree: (parentKey: string, name: string) => Promise<void>,
): Promise<Moved> {
  // In one order for every move, so that two of them cannot wait for each other for ever.
  const found: unknown[] = await em.find(
    classOf(em, Folder.name),
    {},
    { orderBy: { id: 'asc' }, lockMode: dialect === 'sqlite' ? LockMode.NONE : LockMode.PESSIMISTIC_WRITE },
  );
  const folders = new Map(found.map((row): [string, Row] => [String(read(row, 'id')), Object(row)]));
  const folder = (wanted: string): Row =>
    folders.get(wanted) ??
    fail('MEDIA_FOLDER_NOT_FOUND', 404, 'The folder does not exist.', 'Check the id of the folder.');
  const row = folder(id);
  const target = parentId === null ? undefined : folder(parentId);
  const parentOf = (one: Row): Row | undefined => {
    const parent = read(one, 'parentId');
    return typeof parent === 'string' ? folders.get(parent) : undefined;
  };
  for (let above = target; above !== undefined; above = parentOf(above)) {
    if (above === row)
      fail(
        'MEDIA_FOLDER_CYCLE',
        422,
        'A folder cannot go into itself or into a folder that it holds.',
        'Choose a folder outside of it.',
      );
  }
  /** The folders that the one that moves holds, at any depth. */
  const under: Row[] = [];
  for (let level: readonly Row[] = [row]; level.length > 0;) {
    const ids = new Set(level.map((one) => String(read(one, 'id'))));
    level = [...folders.values()].filter((one) => ids.has(String(read(one, 'parentKey'))));
    under.push(...level);
  }
  const depth = target === undefined ? 1 : Number(read(target, 'depth')) + 1;
  const shift = depth - Number(read(row, 'depth'));
  if (under.some((one) => Number(read(one, 'depth')) + shift > MAX_DEPTH) || depth > MAX_DEPTH) {
    fail(
      'MEDIA_FOLDER_TOO_DEEP',
      422,
      `Folders nest at most ${String(MAX_DEPTH)} deep.`,
      'Put the folder higher in the tree.',
    );
  }
  const parentKey = parentId ?? NIL;
  const called = name ?? String(read(row, 'name'));
  await nameFree(parentKey, called);
  const from = read(row, 'parentId');
  Object.assign(row, { parentId, parentKey, depth, name: called });
  for (const one of under) one['depth'] = Number(read(one, 'depth')) + shift;
  return { row, from: typeof from === 'string' ? from : null };
}
