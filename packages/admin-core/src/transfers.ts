/**
 * BieberKit
 *
 * @file        packages/admin-core/src/transfers.ts
 * @description The export that the admin asks of the server: the request, the states of a transfer, and when to ask again (IO-05, UI-40).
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

import { AdminApiError } from './client.ts';
import type { AdminClient } from './client.ts';
import type { MessageKey } from './messages/en.ts';

const TRANSFERS = '/api/v1/transfers';

/** The most chosen rows that one export takes. */
export const MOST_CHOSEN = 1000;

export type ExportFormat = 'csv' | 'xlsx';

export interface ExportAsked {
  /** The kind of data: the name of an entity, or one that a module declares, such as `users.people`. */
  readonly definition: string;
  readonly format: ExportFormat;
  /** The query of the list that the person looks at. What is about pages is not a part of it. */
  readonly query: Readonly<Record<string, string | number | boolean | undefined>>;
  /** Only these rows. */
  readonly ids?: readonly string[];
  /** The language of the headers of the file. */
  readonly language?: string;
}

export interface ExportedFile {
  /** A signed link that lives a few minutes. */
  readonly url: string;
  /** The name that the file is saved under. */
  readonly name: string;
}

export type ExportAnswer =
  | { readonly state: 'exporting' }
  | { readonly state: 'done'; readonly rows: number; readonly file: ExportedFile }
  | { readonly state: 'failed'; readonly code: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const dataOf = (body: unknown): Record<string, unknown> => {
  const data = isRecord(body) ? body['data'] : undefined;
  return isRecord(data) ? data : {};
};

/** Asks the server for a file, and gives the id of the transfer. */
export async function askExport(client: Pick<AdminClient, 'request'>, asked: ExportAsked): Promise<string> {
  // The chosen rows are taken by their ids alone: a filter of the list as it is now may no longer match one that was chosen.
  const kept = Object.entries(asked.query).filter(
    (entry): entry is [string, string | number | boolean] =>
      entry[1] !== undefined && entry[1] !== '' && (asked.ids === undefined || entry[0] === 'sort'),
  );
  const answer = await client.request('POST', `${TRANSFERS}/exports`, {
    body: {
      definition: asked.definition,
      format: asked.format,
      query: Object.fromEntries(kept.map(([name, value]) => [name, String(value)])),
      ...(asked.ids === undefined ? {} : { ids: asked.ids }),
      ...(asked.language === undefined ? {} : { language: asked.language }),
    },
  });
  const id = dataOf(answer)['id'];
  if (typeof id !== 'string' || id === '') throw new Error('The server took no export.');
  return id;
}

/** The state of a transfer. An answer that cannot be read ends the wait, so that nobody waits for ever. */
export async function readExport(client: Pick<AdminClient, 'request'>, id: string): Promise<ExportAnswer> {
  const data = dataOf(await client.request('GET', `${TRANSFERS}/${encodeURIComponent(id)}`));
  if (data['state'] === 'exporting') return { state: 'exporting' };
  const { file, rows, error } = data;
  if (data['state'] === 'done' && isRecord(file) && typeof rows === 'number') {
    const { url, name } = file;
    if (typeof url === 'string' && typeof name === 'string') return { state: 'done', rows, file: { url, name } };
  }
  const code = isRecord(error) ? error['code'] : undefined;
  return { state: 'failed', code: typeof code === 'string' ? code : 'TRANSFER_FAILED' };
}

/** Stops an export that is not wanted any more: the server removes it with its file. */
export async function cancelExport(client: Pick<AdminClient, 'request'>, id: string): Promise<void> {
  await client.request('DELETE', `${TRANSFERS}/${encodeURIComponent(id)}`);
}

const FIRST_MS = 700;
const MORE_MS = 500;
const LONGEST_MS = 5000;

/** How long to wait before asking again, after it asked `asked` times: soon at first, as most files are made at once. */
export const pollDelay = (asked: number): number => Math.min(LONGEST_MS, FIRST_MS + asked * MORE_MS);

const PROBLEMS: Readonly<Record<string, MessageKey>> = {
  TRANSFER_TOO_MANY_ROWS: 'export.failed.rows',
  TRANSFER_FORBIDDEN: 'export.failed.forbidden',
  TRANSFER_CELL_TOO_LONG: 'export.failed.cell',
  TRANSFER_FILE_TOO_LARGE: 'export.failed.large',
  TRANSFER_QUERY_REFUSED: 'export.failed.query',
};

/** The words for why there is no file, from the code of a transfer that failed or from a refusal of the server. */
export function exportProblem(reason: unknown): MessageKey {
  const code = reason instanceof AdminApiError ? reason.code : reason;
  return typeof code === 'string' && Object.hasOwn(PROBLEMS, code)
    ? (PROBLEMS[code] ?? 'export.failed.other')
    : 'export.failed.other';
}
