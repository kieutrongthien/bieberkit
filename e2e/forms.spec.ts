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

/** The work notes of a ticket as the API answers them now. */
async function notesOf(page: Page, id: string): Promise<Record<string, unknown>[]> {
  const notes = (await readRow(page, TICKETS, id))['notes'];
  return Array.isArray(notes) ? notes.map((note) => recordOf(note)) : [];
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

test('SCH-09 spaces do not fill a required field: the form says so and sends nothing', async () => {
  const page = shared;
  await page.goto('/admin/');
  const id = String((await makeRow(page, ACCOUNTS, { code: 'BLANK-1', name: 'Named' }))['id']);
  await page.goto(`/admin/crm/accounts/${id}`);
  const name = page.getByRole('textbox', { name: 'name' });
  await expect(name).toHaveValue('Named');
  await name.fill('   ');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('This field is required')).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/admin/crm/accounts/${id}$`));
  expect(await readRow(page, ACCOUNTS, id)).toMatchObject({ name: 'Named' });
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

const TICKETS = '/api/v1/crm/tickets';
const TICKET_LIST = /\/admin\/crm\/tickets$/;

test('UI-18 keeping my changes does not delete the line that another person added', async () => {
  const page = shared;
  await page.goto('/admin/');
  const made = await makeRow(page, TICKETS, { title: 'LINES-1', notes: [{ text: 'first', hours: 1 }] });
  const id = String(made['id']);
  await page.goto(`/admin/crm/tickets/${id}`);
  await expect(page.getByRole('textbox', { name: 'Work note 1 text' })).toHaveValue('first');

  const [first] = await notesOf(page, id);
  const other = await callApi(
    page,
    'PATCH',
    `${TICKETS}/${id}`,
    {
      notes: [
        { id: first?.['id'], text: 'first', hours: 1 },
        { text: 'theirs', hours: 2 },
      ],
    },
    { 'if-match': String(made['version']) },
  );
  expect(other.status, JSON.stringify(other.body)).toBe(200);

  await page.getByRole('button', { name: 'Add Work note' }).click();
  await page.getByRole('textbox', { name: 'Work note 2 text' }).fill('mine');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Someone else changed this row')).toBeVisible();
  // The box names the collection that differs, and how many lines each side has.
  await expect(page.getByRole('alert').getByRole('row', { name: 'Work note Lines: 2 Lines: 2' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep my changes on top of theirs' }).click();
  await expect(page.getByRole('textbox', { name: 'Work note 2 text' })).toHaveValue('theirs');
  await expect(page.getByRole('textbox', { name: 'Work note 3 text' })).toHaveValue('mine');
  await saveForm(page, TICKET_LIST);
  expect((await notesOf(page, id)).map((note) => note['text'])).toEqual(['first', 'theirs', 'mine']);
});

/** The draft is kept a moment after the last key. The page is then left without the question about unsaved changes. */
async function leaveWithDraft(page: Page, key: string): Promise<void> {
  await expect
    .poll(() => page.evaluate((id) => Object.keys(localStorage).some((name) => name.endsWith(id)), key))
    .toBe(true);
  await page.goto('/admin/');
}

test('UI-17 a restored draft keeps what others saved since', async () => {
  const page = shared;
  page.on('dialog', (dialog) => void dialog.accept());
  await page.goto('/admin/');
  const row = await makeRow(page, ACCOUNTS, { code: 'DRF-1', name: 'Before', visits: 1 });
  const id = String(row['id']);
  await page.goto(`/admin/crm/accounts/${id}`);
  await page.getByRole('textbox', { name: 'name' }).fill('From the draft');
  await leaveWithDraft(page, id);
  const other = await callApi(
    page,
    'PATCH',
    `${ACCOUNTS}/${id}`,
    { visits: 99, note: 'theirs' },
    { 'if-match': String(row['version']) },
  );
  expect(other.status).toBe(200);
  await page.goto(`/admin/crm/accounts/${id}`);
  await page.getByRole('button', { name: 'Restore the draft' }).click();
  await saveForm(page, ACCOUNT_LIST);
  expect(await readRow(page, ACCOUNTS, id)).toMatchObject({ name: 'From the draft', visits: 99, note: 'theirs' });
});

test('UI-17 a draft has the lines too, and a field that both changed is told when it is restored', async () => {
  const page = shared;
  const made = await makeRow(page, TICKETS, { title: 'DRF-2', notes: [{ text: 'first', hours: 1 }] });
  const id = String(made['id']);
  await page.goto(`/admin/crm/tickets/${id}`);
  await page.getByRole('textbox', { name: 'title' }).fill('DRF-2 mine');
  await page.getByRole('button', { name: 'Add Work note' }).click();
  await page.getByRole('textbox', { name: 'Work note 2 text' }).fill('mine');
  await leaveWithDraft(page, id);
  const [first] = await notesOf(page, id);
  const other = await callApi(
    page,
    'PATCH',
    `${TICKETS}/${id}`,
    {
      title: 'DRF-2 theirs',
      notes: [
        { id: first?.['id'], text: 'first', hours: 1 },
        { text: 'theirs', hours: 2 },
      ],
    },
    { 'if-match': String(made['version']) },
  );
  expect(other.status).toBe(200);
  await page.goto(`/admin/crm/tickets/${id}`);
  await page.getByRole('button', { name: 'Restore the draft' }).click();
  await expect(page.getByRole('alert').getByRole('row', { name: 'title DRF-2 mine DRF-2 theirs' })).toBeVisible();
  await saveForm(page, TICKET_LIST);
  expect(await readRow(page, TICKETS, id)).toMatchObject({ title: 'DRF-2 mine' });
  expect((await notesOf(page, id)).map((note) => note['text'])).toEqual(['first', 'theirs', 'mine']);
});

test('UI-17 a draft of an older version, which does not say what it was made from, is offered with a warning', async () => {
  const page = shared;
  const id = String((await makeRow(page, ACCOUNTS, { code: 'DRF-3', name: 'Before' }))['id']);
  await page.goto(`/admin/crm/accounts/${id}`);
  await page.getByRole('textbox', { name: 'name' }).fill('From an old draft');
  await leaveWithDraft(page, id);
  await page.evaluate((end) => {
    const key = Object.keys(localStorage).find((name) => name.endsWith(end)) ?? '';
    const { at, values } = JSON.parse(localStorage.getItem(key) ?? '{}');
    localStorage.setItem(key, JSON.stringify({ at, values }));
  }, id);
  await page.goto(`/admin/crm/accounts/${id}`);
  await expect(page.getByText('This draft does not say what the record was then')).toBeVisible();
  await page.getByRole('button', { name: 'Restore the draft' }).click();
  await expect(page.getByRole('textbox', { name: 'name' })).toHaveValue('From an old draft');
  await page.getByRole('button', { name: 'Discard', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'name' })).toHaveValue('Before');
});

test('UI-13 the lines stay after a move of the state, and so does what was not saved', async () => {
  const page = shared;
  await page.goto('/admin/');
  const id = String((await makeRow(page, TICKETS, { title: 'MOVE-1', notes: [{ text: 'first', hours: 1 }] }))['id']);
  await page.goto(`/admin/crm/tickets/${id}`);
  const title = page.getByRole('textbox', { name: 'title' });
  await title.fill('MOVE-1 mine');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('dialog').getByLabel('reason').fill('done with it');
  await page.getByRole('dialog').getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('button', { name: 'Reopen', exact: true })).toBeVisible();
  await expect(title).toHaveValue('MOVE-1 mine');
  const line = page.getByRole('textbox', { name: 'Work note 1 text' });
  await expect(line).toHaveValue('first');
  await page.getByRole('button', { name: 'Discard', exact: true }).click();
  await expect(title).toHaveValue('MOVE-1');
  await expect(line).toHaveValue('first');

  // A save after the move changes the title and leaves the line alone.
  await title.fill('MOVE-1 renamed');
  await saveForm(page, TICKET_LIST);
  expect(await readRow(page, TICKETS, id)).toMatchObject({ title: 'MOVE-1 renamed', status: 'closed' });
  expect((await notesOf(page, id)).map((note) => note['text'])).toEqual(['first']);
});

test('UI-18 a record that was opened before shows what it is now', async () => {
  const page = shared;
  await page.goto('/admin/');
  const row = await makeRow(page, ACCOUNTS, { code: 'OLD-1', name: 'Before' });
  const id = String(row['id']);
  await page.goto('/admin/crm/accounts');
  await page.getByRole('link', { name: 'OLD-1' }).click();
  const name = page.getByRole('textbox', { name: 'name' });
  await expect(name).toHaveValue('Before');
  await page.goBack();
  await expect(page.getByRole('link', { name: 'OLD-1' })).toBeVisible();
  const other = await callApi(
    page,
    'PATCH',
    `${ACCOUNTS}/${id}`,
    { name: 'After' },
    { 'if-match': String(row['version']) },
  );
  expect(other.status).toBe(200);
  await page.getByRole('link', { name: 'OLD-1' }).click();
  await expect(name).toHaveValue('After');
  await page.getByRole('textbox', { name: 'note' }).fill('on top');
  await saveForm(page, ACCOUNT_LIST);
  expect(await readRow(page, ACCOUNTS, id)).toMatchObject({ name: 'After', note: 'on top' });
});

test('UI-11 a line that the server refuses says why, and what has no field on the screen is told too', async () => {
  const page = shared;
  await page.goto('/admin/');
  const row = await makeRow(page, TICKETS, { title: 'WHY-1', notes: [{ text: 'one', hours: 1 }] });
  await page.goto(`/admin/crm/tickets/${String(row['id'])}`);
  await page.getByRole('button', { name: 'Add Work note' }).click();
  await page.getByRole('textbox', { name: 'Work note 2 text' }).fill('two');
  await page.route(`**${TICKETS}/*`, (route) =>
    route.request().method() === 'PATCH'
      ? route.fulfill({
          status: 400,
          contentType: 'application/problem+json',
          body: JSON.stringify({
            type: 'about:blank',
            title: 'The request is not valid.',
            status: 400,
            code: 'HTTP_VALIDATION_FAILED',
            errors: [
              { path: 'body.notes.1.text', code: 'taken', message: 'is a note that is there already' },
              { path: 'body.notes', code: 'max', message: 'has more notes than the plan allows' },
              { path: 'body.secretField', code: 'odd', message: 'is not what we expect' },
            ],
          }),
        })
      : route.continue(),
  );
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  const cell = page.getByRole('cell').filter({ has: page.getByRole('textbox', { name: 'Work note 2 text' }) });
  await expect(cell.getByRole('alert')).toHaveText('is a note that is there already');
  await expect(page.getByRole('group', { name: 'Work note' })).toContainText('has more notes than the plan allows');
  await expect(page.getByText(/^secret ?field: is not what we expect$/i)).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Work note 2 text' })).toBeFocused();
  await page.unroute(`**${TICKETS}/*`);
  // What was said about a line goes when the line is changed.
  await page.getByRole('textbox', { name: 'Work note 2 text' }).fill('another');
  await expect(cell.getByRole('alert')).toHaveCount(0);
  await saveForm(page, TICKET_LIST);
});

test('UI-18 a conflict names no id, and tells the time in the zone of the person', async () => {
  const page = shared;
  await page.goto('/admin/');
  const row = await makeRow(page, ACCOUNTS, { code: 'WHO-1', name: 'Before' });
  const id = String(row['id']);
  await page.goto(`/admin/crm/accounts/${id}`);
  const name = page.getByRole('textbox', { name: 'name' });
  await expect(name).toHaveValue('Before');
  const other = await callApi(
    page,
    'PATCH',
    `${ACCOUNTS}/${id}`,
    { name: 'Theirs' },
    { 'if-match': String(row['version']) },
  );
  expect(other.status).toBe(200);
  await name.fill('Mine');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  const said = page.getByText(/^Changed by /);
  await expect(said).toBeVisible();
  const at = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(String((await readRow(page, ACCOUNTS, id))['updatedAt'])));
  const text = ((await said.textContent()) ?? '').replaceAll(/\s+/g, ' ');
  expect(text).toContain(at.replaceAll(/\s+/g, ' '));
  expect(text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}/);
});

test('UI-05 a refusal of the server is told in the language of the person', async () => {
  const page = shared;
  await page.goto('/admin/');
  await makeRow(page, ACCOUNTS, { code: 'SAME-1', name: 'First' });
  await page.evaluate(() => window.localStorage.setItem('bk-admin-language', 'vi'));
  try {
    await page.goto('/admin/crm/accounts/new');
    await page.locator('#code').fill('SAME-1');
    await page.locator('#name').fill('Second');
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(
      page.getByText('Giá trị này đã có ở bản ghi khác, hoặc bản ghi đang được nơi khác dùng'),
    ).toBeVisible();
  } finally {
    await page.evaluate(() => window.localStorage.setItem('bk-admin-language', 'en'));
  }
});
