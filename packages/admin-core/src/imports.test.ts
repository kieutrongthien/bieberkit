/**
 * BieberKit
 *
 * @file        packages/admin-core/src/imports.test.ts
 * @description Tests of the import that the admin follows: what is sent, the step that a state stands for, what is missing before a check, and the words of a failure (IO-02, IO-03, UI-40).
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
import {
  checkImport,
  importFileProblem,
  importProblem,
  importStep,
  missingColumns,
  openImport,
  readImport,
  readImportRights,
  runImport,
  sendImport,
  templateAddress,
} from './imports.ts';
import type { ImportRights } from './imports.ts';

function fake(...answers: unknown[]): { client: Pick<AdminClient, 'request'>; calls: unknown[][] } {
  const calls: unknown[][] = [];
  return {
    calls,
    client: {
      request: async (...call) => {
        calls.push(call);
        return answers[Math.min(calls.length, answers.length) - 1];
      },
    },
  };
}

const rights: ImportRights = {
  key: 'email',
  policies: ['skip', 'overwrite', 'fail'],
  columns: [
    { key: 'name', label: { en: 'Name' }, kind: 'text', required: true },
    { key: 'email', label: { en: 'Email' }, kind: 'text', required: false },
    { key: 'note', label: { en: 'Note' }, kind: 'text', required: false },
  ],
};

describe('IO-02 what the caller may import', () => {
  it('IO-02 reads the import of one kind of data, and nothing for a caller who may not import it', async () => {
    const answer = {
      data: [
        { name: 'shop.Item', export: true },
        {
          name: 'users.people',
          import: { key: 'email', policies: ['skip', 'fail', 'later'], columns: rights.columns },
        },
      ],
    };
    expect(await readImportRights(fake(answer).client, 'users.people')).toEqual({
      key: 'email',
      policies: ['skip', 'fail'],
      columns: rights.columns,
    });
    expect(await readImportRights(fake(answer).client, 'shop.Item')).toBeUndefined();
    expect(await readImportRights(fake(answer).client, 'other.Thing')).toBeUndefined();
    expect(await readImportRights(fake(undefined).client, 'users.people')).toBeUndefined();
  });
});

describe('IO-02 S-01 sending a file', () => {
  it('IO-02 asks for a link, sends the bytes there with no cookie, and says that they are there', async () => {
    const { client, calls } = fake(
      { data: { id: 'i1', upload: { url: '/store/x', method: 'PUT', headers: { 'content-type': 'text/csv' } } } },
      {},
    );
    const sent: unknown[] = [];
    const body = { name: 'People.CSV', size: 12 };
    const id = await sendImport(client, { definition: 'users.people', file: body, language: 'vi' }, async (...call) => {
      sent.push(call);
      return new Response(null, { status: 200 });
    });
    expect(id).toBe('i1');
    expect(calls).toEqual([
      [
        'POST',
        '/api/v1/transfers/imports',
        { body: { definition: 'users.people', filename: 'People.CSV', size: 12, language: 'vi' } },
      ],
      ['POST', '/api/v1/transfers/imports/i1/uploaded', { body: {} }],
    ]);
    expect(sent).toEqual([
      ['/store/x', { method: 'PUT', headers: { 'content-type': 'text/csv' }, body, credentials: 'omit' }],
    ]);
  });

  it('IO-02 removes the import when the storage does not take the file', async () => {
    const { client, calls } = fake(
      { data: { id: 'i2', upload: { url: '/s', method: 'PUT', headers: {} } } },
      undefined,
    );
    await expect(
      sendImport(
        client,
        { definition: 'a.B', file: { name: 'a.csv', size: 1 } },
        async () => new Response(null, { status: 403 }),
      ),
    ).rejects.toBeInstanceOf(AdminApiError);
    expect(calls.at(-1)).toEqual(['DELETE', '/api/v1/transfers/i2']);
  });

  it('IO-02 says before a file is sent that it cannot be one', () => {
    expect(importFileProblem({ name: 'a.xlsx', size: 1 })).toBeUndefined();
    expect(importFileProblem({ name: 'a.csv', size: 0 })).toBe('import.failed.empty');
    expect(importFileProblem({ name: 'a.pdf', size: 1 })).toBe('import.failed.type');
  });

  it('IO-02 gives the address of the empty file with the headers', () => {
    expect(templateAddress('shop.Item', 'xlsx', 'zh')).toBe(
      '/api/v1/transfers/definitions/shop.Item/template?format=xlsx&language=zh',
    );
  });
});

const view = (data: Record<string, unknown>) => readImport(fake({ data }).client, 'i1');

describe('IO-02 the steps of an import', () => {
  it('IO-02 reads the state with the headers, the suggestion, the counts and the problems', async () => {
    expect(
      await view({
        state: 'checked',
        filename: 'a.csv',
        headers: ['Name', 'Mail'],
        sample: [['Ann', 'a@example.test']],
        mapping: { name: 0 },
        policy: 'skip',
        rows: 3,
        processed: 3,
        counts: { rows: 3, passed: 2, failed: 1 },
        problems: [{ row: 2, column: 'name', code: 'X', message: 'is needed' }],
        failedFile: { url: '/f', name: 'errors.csv' },
      }),
    ).toEqual({
      state: 'checked',
      filename: 'a.csv',
      headers: ['Name', 'Mail'],
      sample: [['Ann', 'a@example.test']],
      mapping: { name: 0 },
      policy: 'skip',
      rows: 3,
      processed: 3,
      counts: { rows: 3, passed: 2, failed: 1 },
      problems: [{ row: 2, column: 'name', code: 'X', message: 'is needed' }],
      failedFile: { url: '/f', name: 'errors.csv' },
    });
  });

  it('IO-02 takes an answer that it cannot read as a failure, so that nobody waits for ever', async () => {
    for (const data of [{}, { state: 'later' }])
      expect(await view(data)).toMatchObject({ state: 'failed', code: 'TRANSFER_FAILED' });
  });

  it('IO-02 names the step of each state, and whether the server is at work', () => {
    expect(importStep('inspecting')).toEqual({ step: 'columns', busy: true });
    expect(importStep('uploaded')).toEqual({ step: 'columns', busy: false });
    expect(importStep('checking')).toEqual({ step: 'result', busy: true });
    expect(importStep('checked')).toEqual({ step: 'result', busy: false });
    expect(importStep('running')).toEqual({ step: 'run', busy: true });
    for (const state of ['done', 'cancelled', 'failed'] as const)
      expect(importStep(state)).toEqual({ step: 'run', busy: false });
    expect(importStep('uploading')).toEqual({ step: 'file', busy: false });
  });

  it('IO-02 goes on with the newest import that is not done, which the server keeps', async () => {
    const { client, calls } = fake({
      data: [
        { id: 'a', state: 'uploading' },
        { id: 'b', state: 'done' },
        { id: 'c', state: 'checked' },
        { id: 'd', state: 'running' },
      ],
    });
    expect(await openImport(client, 'users.people')).toBe('c');
    expect(calls[0]?.slice(0, 2)).toEqual(['GET', '/api/v1/transfers?kind=import&definition=users.people']);
    expect(await openImport(fake({ data: [] }).client, 'a.B')).toBeUndefined();
  });

  it('IO-03 says which columns are missing before a check: the required ones, and the key when records are matched', () => {
    expect(missingColumns(rights, {}, 'fail')).toEqual(['name']);
    expect(missingColumns(rights, { name: 0 }, 'fail')).toEqual([]);
    expect(missingColumns(rights, { name: 0 }, 'skip')).toEqual(['email']);
    expect(missingColumns(rights, { name: 0, email: 1 }, 'overwrite')).toEqual([]);
  });

  it('IO-02 asks for the dry run and the run', async () => {
    const { client, calls } = fake({});
    // The language of the admin now, in which the server says what is wrong with a row.
    await checkImport(client, 'i1', { name: 0 }, 'skip', 'vi');
    await runImport(client, 'i1');
    expect(calls).toEqual([
      [
        'POST',
        '/api/v1/transfers/imports/i1/check',
        { body: { mapping: { name: 0 }, policy: 'skip', language: 'vi' } },
      ],
      ['POST', '/api/v1/transfers/imports/i1/run', { body: {} }],
    ]);
  });

  it('UI-40 names the reason that a person can act on', () => {
    expect(importProblem('TRANSFER_FILE_UNREADABLE')).toBe('import.failed.unreadable');
    expect(importProblem('TRANSFER_TOO_MANY_ROWS')).toBe('import.failed.rows');
    expect(importProblem('TRANSFER_FILE_TOO_LARGE')).toBe('import.failed.large');
    expect(importProblem('TRANSFER_FORBIDDEN')).toBe('import.failed.forbidden');
    expect(importProblem('TRANSFER_TOO_MANY_OPEN')).toBe('import.failed.open');
    expect(importProblem('TRANSFER_XLSX_UNAVAILABLE')).toBe('import.failed.xlsx');
    expect(importProblem(new AdminApiError(413, 'TRANSFER_FILE_TOO_LARGE', 'no', 'fix'))).toBe('import.failed.large');
    expect(importProblem(new Error('offline'))).toBe('import.failed.other');
  });
});
