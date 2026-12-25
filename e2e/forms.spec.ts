/**
 * BieberKit
 *
 * @file        e2e/forms.spec.ts
 * @description Browser tests of the generic form: a save changes only what the person changed, for a person outside of UTC.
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

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { ACCOUNTS, callApi, makeRow, ownAddress, recordOf, signIn } from './support.ts';

// One sign in for the file: the sign in route limits how often an address may try. The person is seven hours ahead of the server.
test.describe.configure({ mode: 'serial' });
let shared: Page;
let closeShared: (() => Promise<void>) | undefined;
test.beforeAll(async ({ browser }) => {
  const context = await browser.newContext({ timezoneId: 'Asia/Ho_Chi_Minh' });
  closeShared = () => context.close();
  shared = await context.newPage();
  await signIn(shared);
});
test.afterAll(async () => {
  await closeShared?.();
});
test.beforeEach(() => ownAddress(shared));

/** The record as the API answers it now. */
async function readRow(page: Page, path: string, id: string): Promise<Record<string, unknown>> {
  const answer = await callApi(page, 'GET', `${path}/${id}`);
  expect(answer.status).toBe(200);
  return recordOf(recordOf(answer.body)['data']);
}

/** Presses Save and waits for the list, where a save that passed leads. */
async function saveForm(page: Page, list: RegExp): Promise<void> {
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page).toHaveURL(list);
}

const ACCOUNT_LIST = /\/admin\/crm\/accounts$/;

test('UI-11 a date and time does not move when another field is saved', async () => {
  const page = shared;
  await page.goto('/admin/');
  const meeting = '2026-06-01T10:00:42.123Z';
  const id = String((await makeRow(page, ACCOUNTS, { code: 'TIME-1', name: 'Timed', meeting }))['id']);
  for (const note of ['first', 'second']) {
    await page.goto(`/admin/crm/accounts/${id}`);
    await expect(page.getByLabel('meeting')).toHaveValue('2026-06-01T17:00');
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0);
    await page.getByRole('textbox', { name: 'note' }).fill(note);
    await saveForm(page, ACCOUNT_LIST);
    expect(await readRow(page, ACCOUNTS, id)).toMatchObject({ note, meeting });
  }
  await page.goto(`/admin/crm/accounts/${id}`);
  await page.getByLabel('meeting').fill('2026-06-01T18:30');
  await saveForm(page, ACCOUNT_LIST);
  expect(await readRow(page, ACCOUNTS, id)).toMatchObject({ meeting: '2026-06-01T11:30:00.000Z' });
});

test('UI-11 an amount of money is shown and changed in the form', async () => {
  const page = shared;
  await page.goto('/admin/');
  const price = { amount: '1500000', currency: 'VND' };
  const id = String((await makeRow(page, ACCOUNTS, { code: 'MONEY-1', name: 'Priced', price }))['id']);
  await page.goto(`/admin/crm/accounts/${id}`);
  await expect(page.getByLabel('price')).toHaveValue('1500000');
  await page.getByLabel('price').fill('2000000');
  await saveForm(page, ACCOUNT_LIST);
  expect(await readRow(page, ACCOUNTS, id)).toMatchObject({ price: { amount: '2000000', currency: 'VND' } });

  await page.goto(`/admin/crm/accounts/${id}`);
  await page.getByLabel('price').fill('');
  await saveForm(page, ACCOUNT_LIST);
  expect(await readRow(page, ACCOUNTS, id)).toMatchObject({ price: null });
});
