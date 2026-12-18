/**
 * BieberKit
 *
 * @file        packages/admin-core/src/documents.test.ts
 * @description Tests of the calls that the admin makes to print a document: the list, the request, the state of a render and the words for why there is no file (MOD-14, DOC-02, DOC-06).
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

import { describe, expect, it } from 'vitest';
import { AdminApiError } from './client.ts';
import type { AdminClient } from './client.ts';
import { askDocument, cancelDocument, documentProblem, listDocuments, readDocument } from './documents.ts';

function fake(answer: unknown): { client: Pick<AdminClient, 'request'>; calls: unknown[][] } {
  const calls: unknown[][] = [];
  return {
    calls,
    client: {
      request: async (...call) => {
        calls.push(call);
        return answer;
      },
    },
  };
}

describe('DOC-02 the documents that a person may print', () => {
  it('DOC-02 lists those of one entity, with their names in the language that is asked for', async () => {
    const { client, calls } = fake({
      data: [
        { name: 'sales.invoice', entity: 'sales.Invoice', label: { en: 'Invoice', vi: 'Hóa đơn' } },
        { name: 'sales.receipt', entity: 'sales.Receipt', label: { en: 'Receipt' } },
      ],
    });
    expect(await listDocuments(client, 'sales.Invoice', 'vi')).toEqual([{ name: 'sales.invoice', label: 'Hóa đơn' }]);
    expect(await listDocuments(client, 'sales.Invoice', 'zh')).toEqual([{ name: 'sales.invoice', label: 'Invoice' }]);
    expect(calls[0]).toEqual(['GET', '/api/v1/documents/definitions']);
  });

  it('DOC-02 lists none for an answer that cannot be read', async () => {
    expect(await listDocuments(fake({ data: 'x' }).client, 'sales.Invoice', 'en')).toEqual([]);
  });
});

describe('DOC-03 asking for a document and waiting for it', () => {
  it('DOC-03 asks for one record in a language, and gives the id of the render', async () => {
    const { client, calls } = fake({ data: { id: 'r1' } });
    expect(await askDocument(client, 'sales.invoice', 'a/b', 'vi')).toBe('r1');
    expect(calls[0]).toEqual(['POST', '/api/v1/documents/sales.invoice/a%2Fb', { body: { language: 'vi' } }]);
  });

  it('DOC-03 an answer with no id is an error, so that nobody waits for ever', async () => {
    await expect(askDocument(fake({ data: {} }).client, 'sales.invoice', 'x', 'en')).rejects.toThrow(
      'took no document',
    );
  });

  it('DOC-06 reads the state of a render and the link of its file', async () => {
    expect(await readDocument(fake({ data: { state: 'rendering' } }).client, 'r1')).toEqual({ state: 'rendering' });
    expect(
      await readDocument(
        fake({ data: { state: 'done', file: { url: 'memory://x', name: 'sales-invoice-2026-12-18.pdf' } } }).client,
        'r1',
      ),
    ).toEqual({ state: 'done', file: { url: 'memory://x', name: 'sales-invoice-2026-12-18.pdf' } });
    expect(
      await readDocument(fake({ data: { state: 'failed', error: { code: 'DOCUMENT_FORBIDDEN' } } }).client, 'r1'),
    ).toEqual({
      state: 'failed',
      code: 'DOCUMENT_FORBIDDEN',
    });
  });

  it('DOC-06 a state that cannot be read ends the wait as a failure', async () => {
    expect(await readDocument(fake({ data: { state: 'done' } }).client, 'r1')).toEqual({
      state: 'failed',
      code: 'DOCUMENT_FAILED',
    });
  });

  it('DOC-06 cancels a render that nobody waits for', async () => {
    const { client, calls } = fake(undefined);
    await cancelDocument(client, 'r1');
    expect(calls[0]).toEqual(['DELETE', '/api/v1/documents/renders/r1']);
  });
});

describe('DOC-05 the words for why there is no file', () => {
  it('DOC-05 has words for a code of a render and of a refusal of the server, and a general one for the rest', () => {
    expect(documentProblem('DOCUMENT_FORBIDDEN')).toBe('document.failed.forbidden');
    expect(documentProblem('DOCUMENT_NOT_FOUND')).toBe('document.failed.missing');
    expect(documentProblem('DOCUMENT_GLYPH_MISSING')).toBe('document.failed.glyph');
    expect(documentProblem('DOCUMENT_TOO_MANY')).toBe('document.failed.many');
    expect(documentProblem(new AdminApiError(429, 'DOCUMENT_TOO_MANY', 'x', 'y'))).toBe('document.failed.many');
    expect(documentProblem('DOCUMENT_RENDER_FAILED')).toBe('document.failed.other');
    expect(documentProblem(new Error('x'))).toBe('document.failed.other');
  });
});
