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
