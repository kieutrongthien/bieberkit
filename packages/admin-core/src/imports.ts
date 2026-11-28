/**
 * BieberKit
 *
 * @file        packages/admin-core/src/imports.ts
 * @description The import that the admin asks of the server and follows: the rights, the upload, the steps of a state, and the words of a failure (IO-02, IO-03, S-01, UI-40).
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

type Calls = Pick<AdminClient, 'request'>;

export type ImportPolicy = 'skip' | 'overwrite' | 'fail';

export interface ImportColumnRight {
  readonly key: string;
  /** The words of the column, by language. */
  readonly label: Readonly<Record<string, string>>;
  readonly kind: string;
  readonly values?: readonly string[];
  /** A new record needs it. */
  readonly required: boolean;
}

/** What the caller may import of one kind of data. */
export interface ImportRights {
  /** The column that records are matched by, for a caller who may. */
  readonly key?: string;
  readonly policies: readonly ImportPolicy[];
  readonly columns: readonly ImportColumnRight[];
}

export type ImportState =
  | 'uploading'
  | 'inspecting'
  | 'uploaded'
  | 'checking'
  | 'checked'
  | 'running'
  | 'done'
  | 'failed'
  | 'cancelled';

export interface ImportProblemRow {
  /** The line that a spreadsheet shows: the header is 1. */
  readonly row: number;
  readonly column?: string;
  readonly code: string;
  readonly message: string;
}

export interface ImportView {
  readonly state: ImportState;
  readonly filename: string;
  readonly headers: readonly string[];
  readonly sample: readonly (readonly string[])[];
  /** The columns of the data by the index of the column of the file: suggested, then as chosen. */
  readonly mapping: Readonly<Record<string, number>>;
  readonly policy?: ImportPolicy;
  /** Rows of the file below the header. */
  readonly rows: number;
  readonly processed: number;
  readonly counts?: Readonly<Record<string, number>>;
  readonly problems: readonly ImportProblemRow[];
  /** A signed link of a few minutes to the rows that failed. */
  readonly failedFile?: { readonly url: string; readonly name: string };
  /** Why it failed. */
  readonly code?: string;
}

const STATES: readonly ImportState[] = [
  'uploading',
  'inspecting',
  'uploaded',
  'checking',
  'checked',
  'running',
  'done',
  'failed',
  'cancelled',
];
const POLICIES: readonly ImportPolicy[] = ['skip', 'overwrite', 'fail'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const listOf = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : []);
const textOf = (value: unknown): string => (typeof value === 'string' ? value : '');
const textsOf = (value: unknown): string[] => listOf(value).map(textOf);
const numberOf = (value: unknown): number => (typeof value === 'number' ? value : 0);
const numbersOf = (value: unknown): Record<string, number> =>
  Object.fromEntries(
    Object.entries(isRecord(value) ? value : {}).filter(
      (entry): entry is [string, number] => typeof entry[1] === 'number',
    ),
  );
const dataOf = (body: unknown): unknown => (isRecord(body) ? body['data'] : undefined);
const objectOf = (body: unknown): Record<string, unknown> => {
  const data = dataOf(body);
  return isRecord(data) ? data : {};
};
const policyOf = (value: unknown): ImportPolicy | undefined => POLICIES.find((policy) => policy === value);

export async function readImportRights(client: Calls, definition: string): Promise<ImportRights | undefined> {
  const answer = await client.request('GET', `${TRANSFERS}/definitions`);
  const found = listOf(dataOf(answer))
    .filter(isRecord)
    .find((item) => item['name'] === definition);
  const rights = found?.['import'];
  if (!isRecord(rights)) return undefined;
  const key = textOf(rights['key']);
  return {
    ...(key === '' ? {} : { key }),
    policies: listOf(rights['policies']).flatMap((value) => policyOf(value) ?? []),
    columns: listOf(rights['columns'])
      .filter(isRecord)
      .map((column) => ({
        key: textOf(column['key']),
        label: Object.fromEntries(
          Object.entries(isRecord(column['label']) ? column['label'] : {}).map(([code, word]) => [code, textOf(word)]),
        ),
        kind: textOf(column['kind']),
        ...(Array.isArray(column['values']) ? { values: textsOf(column['values']) } : {}),
        required: column['required'] === true,
      })),
  };
}

/** A file that cannot be an import is said at once, before anything is sent. */
export function importFileProblem(file: { readonly name: string; readonly size: number }): MessageKey | undefined {
  if (!/\.(csv|xlsx)$/i.test(file.name)) return 'import.failed.type';
  return file.size === 0 ? 'import.failed.empty' : undefined;
}

export const templateAddress = (definition: string, format: 'csv' | 'xlsx', language: string): string =>
  `${TRANSFERS}/definitions/${encodeURIComponent(definition)}/template?format=${format}&language=${encodeURIComponent(language)}`;

const addressOf = (id: string): string => `${TRANSFERS}/${encodeURIComponent(id)}`;

/** Cancels an import, or removes it. One that is writing rows stays as cancelled, with what it wrote. */
export async function removeImport(client: Calls, id: string): Promise<void> {
  await client.request('DELETE', addressOf(id));
}

/**
 * Sends a file: a signed link, the bytes to the storage with the headers that were signed and no cookie, and the word that they are
 * there (S-01). Gives the id of the import.
 */
export async function sendImport<File extends { readonly name: string; readonly size: number }>(
  client: Calls,
  asked: { readonly definition: string; readonly file: File; readonly language?: string },
  send: (
    url: string,
    init: { method: string; headers: Record<string, string>; body: File; credentials: 'omit' },
  ) => Promise<{
    readonly ok: boolean;
    readonly status: number;
  }>,
): Promise<string> {
  const begun = objectOf(
    await client.request('POST', `${TRANSFERS}/imports`, {
      body: {
        definition: asked.definition,
        filename: asked.file.name,
        size: asked.file.size,
        ...(asked.language === undefined ? {} : { language: asked.language }),
      },
    }),
  );
  const id = textOf(begun['id']);
  const upload = isRecord(begun['upload']) ? begun['upload'] : {};
  if (id === '' || textOf(upload['url']) === '') throw new Error('The server took no import.');
  try {
    const sent = await send(textOf(upload['url']), {
      method: textOf(upload['method']) || 'PUT',
      headers: Object.fromEntries(
        Object.entries(isRecord(upload['headers']) ? upload['headers'] : {}).map(([key, value]) => [
          key,
          textOf(value),
        ]),
      ),
      body: asked.file,
      credentials: 'omit',
    });
    if (!sent.ok)
      throw new AdminApiError(sent.status, 'ADMIN_UPLOAD_REFUSED', 'The storage did not take the file.', 'Try again.');
    await client.request('POST', `${TRANSFERS}/imports/${encodeURIComponent(id)}/uploaded`, { body: {} });
  } catch (error) {
    // An upload that did not arrive would count among the imports that are open.
    await removeImport(client, id).catch(() => undefined);
    throw error;
  }
  return id;
}

export async function checkImport(
  client: Calls,
  id: string,
  mapping: Readonly<Record<string, number>>,
  policy: ImportPolicy,
  language?: string,
): Promise<void> {
  const body = { mapping, policy, ...(language === undefined ? {} : { language }) };
  await client.request('POST', `${TRANSFERS}/imports/${encodeURIComponent(id)}/check`, { body });
}

export async function runImport(client: Calls, id: string): Promise<void> {
  await client.request('POST', `${TRANSFERS}/imports/${encodeURIComponent(id)}/run`, { body: {} });
}

/** The state of an import. An answer that cannot be read is a failure, so that nobody waits for ever. */
export async function readImport(client: Calls, id: string): Promise<ImportView> {
  const data = objectOf(await client.request('GET', addressOf(id)));
  const state = STATES.find((candidate) => candidate === data['state']);
  const error = data['error'];
  const code = isRecord(error) ? textOf(error['code']) : '';
  const file = data['failedFile'];
  const policy = policyOf(data['policy']);
  const counts = data['counts'];
  return {
    state: state ?? 'failed',
    filename: textOf(data['filename']),
    headers: textsOf(data['headers']),
    sample: listOf(data['sample']).map(textsOf),
    mapping: numbersOf(data['mapping']),
    ...(policy === undefined ? {} : { policy }),
    rows: numberOf(data['rows']),
    processed: numberOf(data['processed']),
    ...(isRecord(counts) ? { counts: numbersOf(counts) } : {}),
    problems: listOf(data['problems'])
      .filter(isRecord)
      .map((problem) => {
        const column = textOf(problem['column']);
        return {
          row: numberOf(problem['row']),
          ...(column === '' ? {} : { column }),
          code: textOf(problem['code']),
          message: textOf(problem['message']),
        };
      }),
    ...(isRecord(file) ? { failedFile: { url: textOf(file['url']), name: textOf(file['name']) } } : {}),
    ...(state === undefined || code !== '' ? { code: code === '' ? 'TRANSFER_FAILED' : code } : {}),
  };
}

const OPEN: readonly string[] = ['inspecting', 'uploaded', 'checking', 'checked', 'running'];

/** The newest import of this data that is not done, so that a person who closed the window goes on where they were. */
export async function openImport(client: Calls, definition: string): Promise<string | undefined> {
  const answer = await client.request('GET', `${TRANSFERS}?kind=import&definition=${encodeURIComponent(definition)}`);
  const found = listOf(dataOf(answer))
    .filter(isRecord)
    .find((item) => OPEN.includes(textOf(item['state'])));
  return found === undefined ? undefined : textOf(found['id']);
}

/** The four steps of the window: the file, the columns, what the dry run found, and the run. */
export type ImportStep = 'file' | 'columns' | 'result' | 'run';

export function importStep(state: ImportState): { readonly step: ImportStep; readonly busy: boolean } {
  switch (state) {
    case 'uploading':
      return { step: 'file', busy: false };
    case 'inspecting':
    case 'uploaded':
      return { step: 'columns', busy: state === 'inspecting' };
    case 'checking':
    case 'checked':
      return { step: 'result', busy: state === 'checking' };
    default:
      return { step: 'run', busy: state === 'running' };
  }
}

/** The columns that have to be mapped still: those that a new record needs, and the key when records are matched by it. */
export function missingColumns(
  rights: ImportRights,
  mapping: Readonly<Record<string, number>>,
  policy: ImportPolicy,
): string[] {
  return rights.columns
    .filter((column) => column.required || (policy !== 'fail' && column.key === rights.key))
    .map((column) => column.key)
    .filter((key) => !Object.hasOwn(mapping, key));
}

const PROBLEMS: Readonly<Record<string, MessageKey>> = {
  TRANSFER_FILE_UNREADABLE: 'import.failed.unreadable',
  STORAGE_UPLOAD_REJECTED: 'import.failed.unreadable',
  TRANSFER_TOO_MANY_ROWS: 'import.failed.rows',
  TRANSFER_FILE_TOO_LARGE: 'import.failed.large',
  STORAGE_TOO_LARGE: 'import.failed.large',
  TRANSFER_FORBIDDEN: 'import.failed.forbidden',
  TRANSFER_TOO_MANY_OPEN: 'import.failed.open',
  TRANSFER_XLSX_UNAVAILABLE: 'import.failed.xlsx',
};

/** The words for why an import did not go on, from the code of one that failed or from a refusal of the server. */
export function importProblem(reason: unknown): MessageKey {
  const code = reason instanceof AdminApiError ? reason.code : reason;
  return typeof code === 'string' && Object.hasOwn(PROBLEMS, code)
    ? (PROBLEMS[code] ?? 'import.failed.other')
    : 'import.failed.other';
}
