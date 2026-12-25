/**
 * BieberKit
 *
 * @file        e2e/lists.spec.ts
 * @description The generic list in a browser: it keeps its page, its filters and the chosen rows, and one bar searches and filters it (UI-03, UI-11).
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
import { ACCOUNTS, makeRow, ownAddress, recordOf, signIn } from './support.ts';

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

/** The list of the accounts whose `visits` is this number, so that the rows of another test are not in it. */
const listAt = (visits: number, more = ''): string =>
  `/admin/crm/accounts?filters=${encodeURIComponent(
    JSON.stringify([{ field: 'visits', op: 'eq', value: String(visits) }]),
  )}&sort=code${more}`;

const link = (page: Page, code: string) => page.getByRole('link', { name: code, exact: true });
const rowOf = (page: Page, code: string) => page.getByRole('row').filter({ has: link(page, code) });
const toPage = (page: Page, number: number) => page.locator(`.ant-pagination-item-${String(number)}`).click();
/** Accounts named `<prefix>-01`, `<prefix>-02` and so on. */
async function accounts(page: Page, prefix: string, count: number, visits: number): Promise<void> {
  for (let at = 1; at <= count; at += 1) {
    const code = `${prefix}-${String(at).padStart(2, '0')}`;
    await makeRow(page, ACCOUNTS, { code, name: `Name of ${code}`, visits });
  }
}

const TICKETS = '/api/v1/crm/tickets';

async function pick(page: Page, select: string, ...options: string[]): Promise<void> {
  await page.getByRole('combobox', { name: select, exact: true }).click();
  for (const option of options)
    await page
      .locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)')
      .getByTitle(option, { exact: true })
      .click();
  if (options.length > 1) await page.keyboard.press('Escape');
}

/** A condition under "More filters". */
async function condition(page: Page, field: string, op: string): Promise<void> {
  const more = page.getByText('More filters', { exact: true });
  if (!(await page.getByRole('combobox', { name: 'Field' }).isVisible())) await more.click();
  await pick(page, 'Field', field);
  await pick(page, 'Condition', op);
}

test('UI-03 a record goes back to the page and the filters that it was opened from', async () => {
  const page = shared;
  await page.goto('/admin/');
  await accounts(page, 'PG', 27, 4101);
  await page.goto(listAt(4101));
  await expect(link(page, 'PG-01')).toBeVisible();
  expect(page.url()).not.toContain('page=');
  await toPage(page, 2);
  await expect(link(page, 'PG-27')).toBeVisible();
  await expect(page).toHaveURL(/page=2/);

  await link(page, 'PG-27').click();
  await expect(page.getByRole('textbox', { name: 'name' })).toHaveValue('Name of PG-27');
  await page.goBack();
  await expect(link(page, 'PG-27')).toBeVisible();
  await expect(link(page, 'PG-01')).toHaveCount(0);

  await link(page, 'PG-27').click();
  await page.getByRole('textbox', { name: 'name' }).fill('Saved from page two');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved from page two')).toBeVisible();
  await expect(link(page, 'PG-26')).toBeVisible();
  await expect(link(page, 'PG-01')).toHaveCount(0);
  expect(decodeURIComponent(page.url())).toContain('"field":"visits"');
  await expect(page).toHaveURL(/page=2/);
});

test('UI-03 rows can be chosen on two pages, and a change of the filters drops the choice', async () => {
  const page = shared;
  await page.goto(listAt(4101));
  await rowOf(page, 'PG-01').getByRole('checkbox').check();
  await toPage(page, 2);
  await rowOf(page, 'PG-27').getByRole('checkbox').check();
  await expect(page.getByText('2 selected')).toBeVisible();
  await toPage(page, 1);
  await expect(rowOf(page, 'PG-01').getByRole('checkbox')).toBeChecked();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByText('2 selected')).toHaveCount(0);
});

test('UI-03 a delete of the last row of a page shows the page before', async () => {
  const page = shared;
  await page.goto('/admin/');
  await accounts(page, 'LAST', 26, 4102);
  await page.goto(listAt(4102, '&page=2'));
  await rowOf(page, 'LAST-26').getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(link(page, 'LAST-25')).toBeVisible();
  await expect(page).not.toHaveURL(/page=2/);
});

test('UI-19 a list that cannot be read again keeps the rows that it has, and says so above them', async () => {
  const page = shared;
  await page.goto(listAt(4102));
  await expect(link(page, 'LAST-02')).toBeVisible();
  await page.route('**/api/v1/crm/accounts?**', (route) =>
    route.fulfill({
      status: 500,
      contentType: 'application/problem+json',
      body: JSON.stringify({ code: 'X', title: 'Broken.', detail: 'Broken.', status: 500 }),
    }),
  );
  await rowOf(page, 'LAST-01').getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  const retry = page.getByRole('button', { name: 'Try again' });
  await expect(retry).toBeVisible({ timeout: 15_000 });
  await expect(link(page, 'LAST-02')).toBeVisible();
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await retry.click();
  await expect(retry).toHaveCount(0);
  await expect(link(page, 'LAST-01')).toHaveCount(0);
});

test('UI-12 the pager offers no page that the API refuses, and the list says to filter for the rest', async () => {
  const page = shared;
  const asked: (string | null)[] = [];
  await page.route('**/api/v1/crm/accounts?**', async (route) => {
    const url = new URL(route.request().url());
    asked.push(url.searchParams.get('page'));
    url.searchParams.set('page', '1');
    const answer = await route.fetch({ url: url.toString() });
    const body = recordOf(await answer.json());
    await route.fulfill({ response: answer, json: { ...body, meta: { ...recordOf(body['meta']), total: 10_126 } } });
  });
  await page.goto('/admin/crm/accounts?page=405');
  await expect(page.locator('.ant-pagination-item-400')).toBeVisible();
  await expect(page.locator('.ant-pagination-item-401')).toHaveCount(0);
  await expect(page.locator('.ant-pagination-item-active')).toHaveText('400');
  await expect(page.getByText(/first 10,000 rows/)).toBeVisible();
  expect(new Set(asked)).toEqual(new Set(['400']));
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('UI-11 a list is searched by the texts of its records, and / goes to the search', async () => {
  const page = shared;
  await page.goto('/admin/');
  await makeRow(page, ACCOUNTS, { code: 'SR-1', name: 'Đặng Thị Mai', visits: 4105 });
  await makeRow(page, ACCOUNTS, { code: 'SR-2', name: 'Someone else', visits: 4105 });
  await page.goto(listAt(4105));
  await expect(link(page, 'SR-2')).toBeVisible();
  await page.keyboard.press('/');
  const search = page.getByRole('searchbox', { name: 'Search by Name' });
  await expect(search).toBeFocused();
  await page.keyboard.type('dang thi', { delay: 20 });
  await expect(link(page, 'SR-2')).toHaveCount(0);
  await expect(link(page, 'SR-1')).toBeVisible();
  await expect(search).toHaveValue('dang thi');
  await expect(page).toHaveURL(/q=dang/);
  await page.reload();
  await expect(search).toHaveValue('dang thi');
  await expect(link(page, 'SR-1')).toBeVisible();
  await expect(link(page, 'SR-2')).toHaveCount(0);
  // Back takes the search away and leaves the filter.
  await page.goBack();
  await expect(search).toHaveValue('');
  await expect(link(page, 'SR-2')).toBeVisible();
  await page.goForward();
  await expect(search).toHaveValue('dang thi');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(search).toHaveValue('');
  await expect(page).not.toHaveURL(/q=|filters=/);
});

test('UI-17 a list that has no text to search opens its filters with /', async () => {
  const page = shared;
  await page.goto('/admin/crm/tickets');
  await expect(page.getByText('More filters', { exact: true })).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  await page.keyboard.press('/');
  await expect(page.getByRole('combobox', { name: 'Field' })).toBeFocused();
});

test('UI-03 the choices of a field are picked by name, one or many, and a condition takes the place of the one before', async () => {
  const page = shared;
  await page.goto('/admin/');
  for (const tier of ['basic', 'gold', 'vip'])
    await makeRow(page, ACCOUNTS, { code: `CH-${tier}`, name: tier, tier, visits: 4103 });
  await page.goto(listAt(4103));
  await pick(page, 'Tier', 'Gold');
  await expect(link(page, 'CH-basic')).toHaveCount(0);
  await expect(link(page, 'CH-gold')).toBeVisible();
  // Two at once: Back undoes one of them.
  await pick(page, 'Active', 'Active: Yes');
  await expect(page).toHaveURL(/active/);
  await page.goBack();
  await expect(page).not.toHaveURL(/active/);
  await expect(link(page, 'CH-gold')).toBeVisible();

  await page.goto(listAt(4103));
  await condition(page, 'Tier', 'is one of');
  await pick(page, 'Value', 'Gold', 'Vip');
  await page.getByRole('button', { name: 'Add filter' }).click();
  await expect(link(page, 'CH-basic')).toHaveCount(0);
  await expect(link(page, 'CH-vip')).toBeVisible();
  await expect(page.getByText('Tier is one of Gold, Vip')).toBeVisible();

  await condition(page, 'Visits', 'is');
  await page.getByRole('textbox', { name: 'Value' }).fill('1');
  await page.getByRole('button', { name: 'Add filter' }).click();
  await expect(page.getByText('Visits is 1', { exact: true })).toBeVisible();
  await expect(page.getByText('Visits is 4103', { exact: true })).toHaveCount(0);
});

test('UI-11 a filter by a relation names the record, also after a reload', async () => {
  const page = shared;
  await page.goto('/admin/');
  const ids: string[] = [];
  for (const name of ['Relation One', 'Relation Two', 'Relation Three']) {
    const id = String((await makeRow(page, ACCOUNTS, { code: name.slice(9), name }))['id']);
    ids.push(id);
    await makeRow(page, TICKETS, { title: `of ${name}`, accountId: id });
  }
  await page.goto('/admin/crm/tickets');
  await page.getByRole('combobox', { name: 'Account' }).fill('Relation One');
  await page.locator('.ant-select-dropdown').getByTitle('Relation One', { exact: true }).click();
  await expect(link(page, 'of Relation One')).toBeVisible();
  await expect(link(page, 'of Relation Two')).toHaveCount(0);

  await page.goto('/admin/crm/tickets');
  await condition(page, 'Account', 'is one of');
  const value = page.getByRole('combobox', { name: 'Value' });
  for (const name of ['Relation One', 'Relation Two']) {
    await value.fill(name);
    await page.locator('.ant-select-dropdown').getByTitle(name, { exact: true }).click();
  }
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Add filter' }).click();
  await expect(link(page, 'of Relation Two')).toBeVisible();
  await expect(link(page, 'of Relation Three')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Account is one of Relation One, Relation Two')).toBeVisible();
  await expect(page.getByText(ids[0] ?? '')).toHaveCount(0);
});

test('UI-03 a day is taken from a picker, and a day of a date and time is the whole day of the person', async () => {
  const page = shared;
  await page.goto('/admin/');
  // Midnight in Ho Chi Minh City is 17:00 UTC of the day before.
  const meetings = {
    'DAY-before': '2026-03-04T16:59:00.000Z',
    'DAY-first': '2026-03-04T17:00:00.000Z',
    'DAY-last': '2026-03-05T16:59:00.000Z',
    'DAY-after': '2026-03-05T17:00:00.000Z',
  };
  for (const [code, meeting] of Object.entries(meetings))
    await makeRow(page, ACCOUNTS, { code, name: code, visits: 4104, meeting, since: meeting.slice(0, 10) });
  await page.goto(listAt(4104));
  await condition(page, 'Meeting', 'is');
  const value = page.getByLabel('Value', { exact: true });
  await expect(value).toHaveAttribute('type', 'date');
  await value.fill('2026-03-05');
  await page.getByRole('button', { name: 'Add filter' }).click();
  await expect(link(page, 'DAY-before')).toHaveCount(0);
  await expect(link(page, 'DAY-after')).toHaveCount(0);
  await expect(link(page, 'DAY-first')).toBeVisible();
  await expect(link(page, 'DAY-last')).toBeVisible();

  await page.goto(listAt(4104));
  await condition(page, 'Since', 'is at least');
  await expect(value).toHaveAttribute('type', 'date');
  await value.fill('2026-03-05');
  await page.getByRole('button', { name: 'Add filter' }).click();
  await expect(link(page, 'DAY-first')).toHaveCount(0);
  await expect(link(page, 'DAY-last')).toBeVisible();
});

test('API-14 a bulk change of 101 rows ends with its result', async () => {
  test.setTimeout(60_000);
  const page = shared;
  await page.goto('/admin/');
  await accounts(page, 'JOB', 101, 4106);
  await page.goto(listAt(4106, '&pageSize=100'));
  await page.getByRole('checkbox', { name: 'Choose every row of this page' }).check();
  await toPage(page, 2);
  await expect(link(page, 'JOB-99')).toBeVisible();
  await rowOf(page, 'JOB-99').getByRole('checkbox').check();
  await expect(page.getByText('101 selected')).toBeVisible();
  await pick(page, 'Change a field', 'Tier');
  await page.getByRole('dialog').getByRole('combobox').click();
  await page
    .locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)')
    .getByTitle('Vip', { exact: true })
    .click();
  await page.getByRole('dialog').getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByText('This is a large change. It runs in the background.')).toBeVisible();
  await expect(page.getByText('101 rows done')).toBeVisible({ timeout: 30_000 });
  await expect(rowOf(page, 'JOB-99').getByRole('cell', { name: 'Vip' })).toBeVisible();
});
