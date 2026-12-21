/**
 * BieberKit
 *
 * @file        packages/admin-core/src/documents.ts
 * @description The calls that the admin makes to print a document: what a person may print, the request, the state of a render and the words for a failure (MOD-14, DOC-02, DOC-06).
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

const DOCUMENTS = '/api/v1/documents';

export interface PrintableDocument {
  /** The name to ask for, such as `sales.invoice`. */
  readonly name: string;
  /** What the button says, in the language of the admin. */
  readonly label: string;
}

export interface PrintedFile {
  /** A signed link that lives a few minutes. */
  readonly url: string;
  readonly name: string;
}

export type DocumentAnswer =
  | { readonly state: 'rendering' }
  | { readonly state: 'done'; readonly file: PrintedFile }
  | { readonly state: 'failed'; readonly code: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const dataOf = (body: unknown): unknown => (isRecord(body) ? body['data'] : undefined);

/** The words of a label in a language, or in English. */
const wordIn = (label: Record<string, unknown>, language: string): string | undefined => {
  for (const code of [language, language.split('-')[0] ?? language, 'en']) {
    const word = Object.hasOwn(label, code) ? label[code] : undefined;
    if (typeof word === 'string' && word !== '') return word;
  }
  return undefined;
};

/** What the person may print of one entity. The server lists only the documents that they hold the permission of. */
export async function listDocuments(
  client: Pick<AdminClient, 'request'>,
  entity: string,
  language: string,
): Promise<readonly PrintableDocument[]> {
  const data = dataOf(await client.request('GET', `${DOCUMENTS}/definitions`));
  if (!Array.isArray(data)) return [];
  const found: PrintableDocument[] = [];
  for (const item of data) {
    if (!isRecord(item) || item['entity'] !== entity || typeof item['name'] !== 'string') continue;
    const label = isRecord(item['label']) ? wordIn(item['label'], language) : undefined;
    found.push({ name: item['name'], label: label ?? item['name'] });
  }
  return found;
}

/** Asks the server for the PDF of one record, and gives the id of the render. */
export async function askDocument(
  client: Pick<AdminClient, 'request'>,
  document: string,
  recordId: string,
  language: string,
): Promise<string> {
  const answer = await client.request(
    'POST',
    `${DOCUMENTS}/${encodeURIComponent(document)}/${encodeURIComponent(recordId)}`,
    { body: { language } },
  );
  const data = dataOf(answer);
  const id = isRecord(data) ? data['id'] : undefined;
  if (typeof id !== 'string' || id === '') throw new Error('The server took no document.');
  return id;
}

/** The state of a render. An answer that cannot be read ends the wait, so that nobody waits for ever. */
export async function readDocument(client: Pick<AdminClient, 'request'>, id: string): Promise<DocumentAnswer> {
  const data = dataOf(await client.request('GET', `${DOCUMENTS}/renders/${encodeURIComponent(id)}`));
  const record = isRecord(data) ? data : {};
  if (record['state'] === 'rendering') return { state: 'rendering' };
  const { file, error } = record;
  if (
    record['state'] === 'done' &&
    isRecord(file) &&
    typeof file['url'] === 'string' &&
    typeof file['name'] === 'string'
  ) {
    return { state: 'done', file: { url: file['url'], name: file['name'] } };
  }
  const code = isRecord(error) ? error['code'] : undefined;
  return { state: 'failed', code: typeof code === 'string' ? code : 'DOCUMENT_FAILED' };
}

/** Stops a render that is not wanted any more: the server removes it with its file. */
export async function cancelDocument(client: Pick<AdminClient, 'request'>, id: string): Promise<void> {
  await client.request('DELETE', `${DOCUMENTS}/renders/${encodeURIComponent(id)}`);
}

const PROBLEMS: Readonly<Record<string, MessageKey>> = {
  DOCUMENT_FORBIDDEN: 'document.failed.forbidden',
  DOCUMENT_NOT_FOUND: 'document.failed.missing',
  DOCUMENT_GLYPH_MISSING: 'document.failed.glyph',
  DOCUMENT_TOO_MANY: 'document.failed.many',
};

/** The words for why there is no file, from the code of a render that failed or from a refusal of the server. */
export function documentProblem(reason: unknown): MessageKey {
  const code = reason instanceof AdminApiError ? reason.code : reason;
  return typeof code === 'string' && Object.hasOwn(PROBLEMS, code)
    ? (PROBLEMS[code] ?? 'document.failed.other')
    : 'document.failed.other';
}
