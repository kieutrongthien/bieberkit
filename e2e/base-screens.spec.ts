/**
 * BieberKit
 *
 * @file        e2e/base-screens.spec.ts
 * @description The screens of the base plugins in a browser: what each does through the real API, who is shown them, their width of 360 px, both palettes, and axe (UI-25, UI-27 to UI-32).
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

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Browser, Download, Locator, Page } from '@playwright/test';
import { callApi, expectPalette, exportFile, followSystem, settle, signIn } from './support.ts';

const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const PASSWORD = 'First-Passw0rd-of-a-person';

let addresses = 0;
/** An address of its own for each browser, so that the limit of sign ins is not shared. */
const nextAddress = (): string => `198.51.100.${String(100 + (addresses += 1))}`;

async function browserOf(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': nextAddress() } });
  const page = await context.newPage();
  await followSystem(page);
  return page;
}

let admin: Page;
test.beforeAll(async ({ browser }) => {
  admin = await browserOf(browser);
  await signIn(admin);
});
test.afterAll(async () => {
  await admin.context().close();
});

/** UI-07 and UI-16: no violation of WCAG 2.2 AA wide in light and dark and at 360 px, and no sideways scroll there. */
async function checkScreen(page: Page, name: string): Promise<void> {
  const views = [
    { width: 1280, height: 800, scheme: 'light' },
    { width: 1280, height: 800, scheme: 'dark' },
    { width: 360, height: 740, scheme: 'light' },
  ] as const;
  for (const view of views) {
    await page.setViewportSize({ width: view.width, height: view.height });
    await page.emulateMedia({ colorScheme: view.scheme, reducedMotion: 'reduce' });
    await expectPalette(page, view.scheme);
    await settle(page);
    const result = await new AxeBuilder({ page }).withTags(RULES).analyze();
    expect(
      result.violations.map((found) => `${found.id}: ${found.nodes.map((node) => node.target.join(' ')).join(' | ')}`),
      `${name} ${view.scheme} ${String(view.width)}`,
    ).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
      `${name} ${String(view.width)} scrolls sideways`,
    ).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
}

const menu = (page: Page) => page.getByRole('navigation', { name: 'Main menu' });

/** UI-39: no code is the text of a screen. What is in a closed "Technical details" or in a tooltip is not read here. */
async function expectNoCodes(page: Page, codes: readonly string[]): Promise<void> {
  const shown = await page.getByRole('main').innerText();
  expect(codes.filter((code) => shown.includes(code))).toEqual([]);
}

/** Chooses an option of an Ant Design select, which lists them at the end of the document. */
async function pick(page: Page, label: string, option: string, type = false): Promise<void> {
  const box = page.getByRole('combobox', { name: label });
  await box.click();
  if (type) await box.fill(option);
  await page.locator('.ant-select-item-option', { hasText: option }).click();
}

/** A person made by the API, for a screen that needs one. */
async function addPerson(name: string): Promise<{ readonly email: string }> {
  const email = `${randomUUID()}@example.com`;
  const made = await callApi(admin, 'POST', '/api/v1/users/users', { name, email, password: PASSWORD });
  expect(made.status, JSON.stringify(made.body)).toBe(201);
  return { email };
}

test.describe('UI-27 the users screens', () => {
  const email = `screens-${randomUUID()}@example.com`;

  test('UI-27 USR-01 USR-02 the list finds people, and a person is added and opened', async () => {
    const page = admin;
    await page.goto('/admin/');
    await menu(page).getByRole('menuitem', { name: 'Users' }).click();
    await expect(page).toHaveURL(/\/admin\/users$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Users' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Administrator' })).toBeVisible();
    await checkScreen(page, 'users-list');

    await page.getByRole('button', { name: 'Add a person' }).click();
    const drawer = page.getByRole('dialog');
    await drawer.getByLabel('Name', { exact: true }).fill('Screens Person');
    await drawer.getByLabel('Email').fill(email);
    await drawer.getByRole('radio', { name: 'Set a password now' }).check();
    await drawer.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await checkScreen(page, 'users-new');
    await drawer.getByRole('button', { name: 'Create' }).click();
    // The page of a person has one heading, which is their name (UI-40).
    await expect(page.getByRole('heading', { level: 1, name: 'Screens Person' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page).toHaveURL(/\/admin\/users\?user=/);

    await page.getByRole('link', { name: 'All people' }).click();
    // The list is searched as the person types, with no key to press (UI-40).
    await page.getByRole('searchbox', { name: 'Search by name or email' }).fill(email);
    await expect(page.getByRole('link', { name: 'Administrator' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Screens Person' })).toBeVisible();

    await page.getByRole('button', { name: 'Actions for Screens Person' }).click();
    await expect(page.getByRole('menuitem', { name: 'Disable' })).toBeVisible();
    await page.getByRole('menuitem', { name: 'Open' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Screens Person' })).toBeVisible();

    await page.getByRole('link', { name: 'All people' }).click();
    await page.getByRole('searchbox', { name: 'Search by name or email' }).fill('nobody at all matches this');
    await expect(page.getByText('Nobody matches.')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByRole('link', { name: 'Administrator' })).toBeVisible();
  });

  test('UI-17 UI-40 a change of a person is saved or discarded in a bar, and leaving with it asks first', async () => {
    const page = admin;
    await page.goto('/admin/users');
    await page.getByRole('searchbox', { name: 'Search by name or email' }).fill(email);
    await page.getByRole('link', { name: 'Screens Person' }).click();
    await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(0);
    const name = page.getByLabel('Name', { exact: true });
    await name.fill('Screens Person changed');
    await expect(page.getByRole('button', { name: 'Save' })).toBeVisible();
    const asked: string[] = [];
    page.once('dialog', (dialog) => {
      asked.push(dialog.message());
      void dialog.dismiss();
    });
    await page.getByRole('link', { name: 'All people' }).click();
    await expect(page).toHaveURL(/\?user=/);
    expect(asked).toEqual(['You have unsaved changes. Leave this page?']);
    await page.getByRole('button', { name: 'Discard' }).click();
    await expect(name).toHaveValue('Screens Person');
    await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(0);
  });

  test('UI-27 USR-05 to USR-09 a person is disabled and enabled, given groups, and their sessions and permissions are shown', async () => {
    const page = admin;
    await page.goto('/admin/users');
    await page.getByRole('searchbox', { name: 'Search by name or email' }).fill(email);
    await page.keyboard.press('Enter');
    await page.getByRole('link', { name: 'Screens Person' }).click();
    await checkScreen(page, 'users-person');

    await page.getByRole('button', { name: 'Disable' }).click();
    await page.getByLabel('Reason').fill('Left for the test');
    await page.getByRole('dialog').getByRole('button', { name: 'Disable' }).click();
    await expect(page.getByText('Disabled', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Enable' }).click();
    // A person who never signed in is in the state that the API calls invited.
    await expect(page.getByText('Not signed in yet', { exact: true })).toBeVisible();

    await page.getByRole('tab', { name: 'Groups' }).click();
    await page.getByRole('combobox', { name: 'Groups' }).fill('sales');
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Groups saved')).toBeVisible();
    await page.reload();
    await expect(page.getByText('sales')).toBeVisible();

    await page.getByRole('tab', { name: 'Sessions' }).click();
    await expect(page.getByText('No sessions.')).toBeVisible();
    await page.getByRole('tab', { name: 'Permissions' }).click();
    await expect(page.getByText('No permissions.')).toBeVisible();
    await checkScreen(page, 'users-permissions');
  });

  test('UI-39 the permissions of a person are read as names, and no code of one is on the screen', async () => {
    const page = admin;
    await page.goto('/admin/users');
    await page.getByRole('link', { name: 'Administrator' }).click();
    await page.getByRole('tab', { name: 'Permissions' }).click();
    await expect(page.getByRole('listitem').getByText('View people', { exact: true })).toBeVisible();
    await checkScreen(page, 'users-permissions-of-admin');
    const reply = await callApi(page, 'GET', '/api/v1/roles/permissions');
    const found: unknown = Reflect.get(Object(reply.body), 'data');
    const codes = (Array.isArray(found) ? found : []).map((row: unknown) => String(Reflect.get(Object(row), 'name')));
    expect(codes.length).toBeGreaterThan(15);
    const text = await page.locator('main').innerText();
    expect(codes.filter((code) => text.includes(code))).toEqual([]);
  });

  test('UI-27 a person without the permission is shown no entry, and the address says that it is not open', async ({
    browser,
  }) => {
    const other = `nobody-${randomUUID()}@example.com`;
    const made = await callApi(admin, 'POST', '/api/v1/users/users', {
      name: 'Nobody',
      email: other,
      password: PASSWORD,
    });
    expect(made.status, JSON.stringify(made.body)).toBe(201);
    const page = await browserOf(browser);
    await page.goto('/admin/');
    await page.getByLabel('Email').fill(other);
    await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();
    await expect(menu(page).getByRole('menuitem', { name: 'Users' })).toHaveCount(0);
    await page.goto('/admin/users');
    await expect(page.getByText('This page is not open to you')).toBeVisible();
    await page.context().close();
  });

  test('UI-27 USR-07 a person is deleted and leaves the list', async () => {
    const page = admin;
    await page.goto('/admin/users');
    await page.getByRole('searchbox', { name: 'Search by name or email' }).fill(email);
    await page.keyboard.press('Enter');
    await page.getByRole('link', { name: 'Screens Person' }).click();
    await page.getByRole('button', { name: 'Delete' }).click();
    // The question names the person.
    const question = page.getByRole('dialog', { name: /Screens Person/ });
    await question.getByRole('button', { name: 'Delete' }).click();
    await expect(page).toHaveURL(/\/admin\/users$/);
    await page.getByRole('searchbox', { name: 'Search by name or email' }).fill(email);
    await page.keyboard.press('Enter');
    await expect(page.getByText('Nobody matches.')).toBeVisible();
  });
});

/** The names in the rows of the table of the people, in their order. */
const namesShown = (page: Page): Promise<string[]> => page.locator('tbody .bk-person-name').allInnerTexts();

test.describe('UI-40 the table of the people', () => {
  const prefix = `Table ${randomUUID().slice(0, 8)}`;
  const people = ['Alpha', 'Bravo', 'Charlie'].map((name) => ({
    name: `${prefix} ${name}`,
    email: `${name.toLowerCase()}-${randomUUID()}@example.com`,
  }));

  async function found(page: Page): Promise<void> {
    await page.goto('/admin/users');
    await page.getByRole('searchbox', { name: 'Search by name or email' }).fill(prefix);
    await expect(page.getByRole('link', { name: `${prefix} Charlie` })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Administrator' })).toHaveCount(0);
  }

  test('UI-40 the people are sorted by a header, and a column that is chosen stays after a reload', async () => {
    const page = admin;
    await page.goto('/admin/');
    for (const person of people) {
      const made = await callApi(page, 'POST', '/api/v1/users/users', { ...person, password: PASSWORD });
      expect(made.status, JSON.stringify(made.body)).toBe(201);
    }
    await found(page);
    // The newest first until a header is pressed.
    await expect.poll(() => namesShown(page)).toEqual(people.map((person) => person.name).toReversed());
    await page.getByRole('columnheader', { name: 'Person' }).click();
    await expect.poll(() => namesShown(page)).toEqual(people.map((person) => person.name));
    await expect(page.getByRole('columnheader', { name: 'Person' })).toHaveAttribute('aria-sort', 'ascending');
    await page.getByRole('columnheader', { name: 'Person' }).click();
    await expect.poll(() => namesShown(page)).toEqual(people.map((person) => person.name).toReversed());

    await expect(page.getByRole('columnheader', { name: 'Email' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Columns' }).click();
    await page.getByRole('checkbox', { name: 'Email' }).check();
    await page.getByRole('checkbox', { name: 'Second factor' }).uncheck();
    await page.getByRole('button', { name: 'Move Added up' }).click();
    await checkScreen(page, 'users-columns');
    // With more columns than the screen holds, the name and the actions of a row stay in view.
    await page.setViewportSize({ width: 900, height: 800 });
    const menuOfRow = page.getByRole('button', { name: `Actions for ${prefix} Alpha` });
    await expect(menuOfRow).toBeInViewport();
    await expect(page.getByRole('link', { name: `${prefix} Alpha` })).toBeInViewport();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.reload();
    await expect(page.getByRole('columnheader', { name: 'Email' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Second factor' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Columns' }).click();
    await page.getByRole('button', { name: 'Reset the table' }).click();
    await expect(page.getByRole('columnheader', { name: 'Email' })).toHaveCount(0);
    await expect(page.getByRole('columnheader', { name: 'Second factor' })).toBeVisible();
  });

  test('UI-40 a view keeps the filters under a name and brings them back', async () => {
    const page = admin;
    await found(page);
    await page.getByRole('combobox', { name: 'State' }).click();
    await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)').getByTitle('Not signed in yet').click();
    await page.getByRole('button', { name: 'Views' }).click();
    await page.getByRole('menuitem', { name: 'Save this view' }).click();
    await page.getByRole('dialog').getByLabel('Name of the view').fill('Waiting people');
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByRole('searchbox', { name: 'Search by name or email' })).toHaveValue('');
    await page.reload();
    await page.getByRole('button', { name: 'Views' }).click();
    await page.getByRole('menuitem', { name: 'Waiting people', exact: true }).click();
    await expect(page.getByRole('searchbox', { name: 'Search by name or email' })).toHaveValue(prefix);
    await expect(page.locator('.ant-select-content-has-value').filter({ hasText: 'Not signed in yet' })).toBeVisible();
    await page.getByRole('button', { name: 'Views' }).click();
    await page.getByRole('menuitem', { name: 'Delete the view Waiting people' }).click();
  });

  test('UI-40 IO-04 the chosen people are exported to a file that a spreadsheet reads', async () => {
    const page = admin;
    await found(page);
    await page.getByRole('checkbox', { name: `Choose ${prefix} Alpha` }).check();
    await page.getByRole('checkbox', { name: `Choose ${prefix} Bravo` }).check();
    await expect(page.getByText('2 selected')).toBeVisible();
    const read = async (rows: RegExp): Promise<string> => {
      const file = await exportFile(page, 'CSV', rows);
      const text = readFileSync(await file.path(), 'utf8');
      await page.getByRole('dialog', { name: 'Export' }).getByRole('button', { name: 'Done' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      return text;
    };
    const chosen = await read(/^Chosen rows \(2\)$/);
    expect(chosen.startsWith('﻿Name,Email,State,')).toBe(true);
    expect(chosen.trimEnd().split('\r\n')).toHaveLength(3);
    expect(chosen).toContain(people[0]?.email);
    expect(chosen).not.toContain(people[2]?.email);
    const all = await read(/^All rows that match the filters$/);
    expect(all.trimEnd().split('\r\n')).toHaveLength(4);
    for (const person of people) expect(all).toContain(person.email);
  });

  test('UI-40 UI-16 the box of an export is without violations while a person chooses and when the file is ready', async () => {
    const page = admin;
    await found(page);
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const box = page.getByRole('dialog', { name: 'Export' });
    await expect(box.getByRole('radio', { name: /^Excel / })).toBeChecked();
    await expect(box.getByText('every column that you may read')).toBeVisible();
    await checkScreen(page, 'export-choose');
    const saving = page.waitForEvent('download');
    await box.getByRole('button', { name: 'Make the file' }).click();
    await saving;
    await expect(box.getByRole('status')).toContainText('The file is ready. Rows: 3.');
    await checkScreen(page, 'export-ready');
    // A new link is asked for each time, as the one before lives only some minutes.
    const again = page.waitForEvent('download');
    await box.getByRole('button', { name: 'Download the file' }).click();
    expect((await again).suggestedFilename()).toMatch(/^users-people-.*\.xlsx$/);
    await box.getByRole('button', { name: 'Done' }).click();
  });

  test('UI-40 an export that fails says why and can be tried again, and one that waits can be cancelled', async () => {
    const page = admin;
    await found(page);
    const states = /\/api\/v1\/transfers\/[0-9a-f-]{36}$/;
    let state: Record<string, unknown> = { state: 'failed', error: { code: 'TRANSFER_TOO_MANY_ROWS' } };
    const cancelled: string[] = [];
    await page.route(states, async (route) => {
      if (route.request().method() === 'DELETE') {
        cancelled.push(route.request().url());
        await route.continue();
      } else await route.fulfill({ json: { data: state } });
    });
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const box = page.getByRole('dialog', { name: 'Export' });
    await box.getByRole('button', { name: 'Make the file' }).click();
    await expect(box.getByRole('alert')).toContainText('Narrow the filters.');
    await checkScreen(page, 'export-failed');
    await box.getByRole('button', { name: 'Try again' }).click();

    state = { state: 'exporting' };
    await box.getByRole('button', { name: 'Make the file' }).click();
    await expect(box.getByRole('status')).toContainText('The file is being made');
    await box.getByRole('button', { name: 'Cancel the export' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect.poll(() => cancelled.length).toBe(1);
    await page.unroute(states);
  });

  test('UI-40 an action on the chosen people answers what was done, and names who was refused', async () => {
    const page = admin;
    await found(page);
    // The administrator is among them: the server refuses that a person disables their own account.
    await page.getByRole('checkbox', { name: 'Choose every row of this page' }).check();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    // Other filters, so the choice is dropped.
    await expect(page.getByRole('group', { name: /selected/ })).toHaveCount(0);

    await page.getByRole('searchbox', { name: 'Search by name or email' }).fill('admin@example.com');
    await expect(page.getByRole('link', { name: `${prefix} Alpha` })).toHaveCount(0);
    await page.getByRole('checkbox', { name: 'Choose Administrator' }).check();
    await page.getByRole('button', { name: 'Disable (1)' }).click();
    await page.getByRole('dialog').getByLabel('Reason').fill('A test of the answer');
    await page.getByRole('dialog').getByRole('button', { name: 'Disable' }).click();
    const refused = page.getByRole('alert').filter({ hasText: '1 not done' });
    await expect(refused).toContainText('0 done');
    await expect(refused).toContainText('Administrator');

    await found(page);
    await page.getByRole('checkbox', { name: 'Choose every row of this page' }).check();
    await expect(page.getByText('3 selected')).toBeVisible();
    await checkScreen(page, 'users-chosen');
    await page.getByRole('button', { name: 'Disable (3)' }).click();
    await page.getByRole('dialog').getByLabel('Reason').fill('A test of many');
    await page.getByRole('dialog').getByRole('button', { name: 'Disable' }).click();
    await expect(page.getByText('3 done')).toBeVisible();
    await expect(page.locator('tbody').getByText('Disabled', { exact: true })).toHaveCount(3);

    await page.getByRole('checkbox', { name: 'Choose every row of this page' }).check();
    await page.getByRole('button', { name: 'Delete (3)' }).click();
    await page.getByRole('dialog', { name: 'Delete 3 people?' }).getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByText('Nobody matches.')).toBeVisible();
  });
});

test.describe('UI-28 the roles screens', () => {
  const name = `ops ${randomUUID().slice(0, 8)}`;

  test('UI-28 ROL-01 to ROL-03 the list shows the roles, and one is added, changed and copied', async () => {
    const page = admin;
    await page.goto('/admin/');
    await menu(page).getByRole('menuitem', { name: 'Roles' }).click();
    await expect(page).toHaveURL(/\/admin\/roles$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Roles' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'admin', exact: true })).toBeVisible();
    await expectNoCodes(page, ['users.read', 'roles.manage']);
    await checkScreen(page, 'roles-list');

    await page.getByRole('button', { name: 'Add a role' }).click();
    const drawer = page.getByRole('dialog');
    await drawer.getByLabel('Role name').fill(name);
    // A permission is found by its name.
    await drawer.getByRole('searchbox', { name: 'Search permissions' }).fill('view people');
    await drawer.getByRole('checkbox', { name: 'View people', exact: true }).check();
    await checkScreen(page, 'roles-new');
    await drawer.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page).toHaveURL(/\/admin\/roles\?role=/);

    // There is nothing to save until something is changed.
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0);
    await page.getByRole('checkbox', { name: 'View roles', exact: true }).check();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('checkbox', { name: 'View roles', exact: true })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'View people', exact: true })).toBeChecked();
    await expectNoCodes(page, ['users.read', 'roles.read']);
    await checkScreen(page, 'roles-role');

    await page.getByRole('button', { name: 'Duplicate' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Duplicate' }).click();
    await expect(page.getByRole('heading', { level: 1, name: `${name} copy` })).toBeVisible();
  });

  test('UI-28 ROL-04 ROL-05 the role is given and taken, and deleting it asks who takes its members', async () => {
    const page = admin;
    const person = await addPerson('Role Holder');
    await page.goto('/admin/roles');
    await page.getByRole('link', { name, exact: true }).click();
    await page.getByRole('tab', { name: /Members/ }).click();
    await expect(page.getByText('Nobody holds this role.')).toBeVisible();
    await pick(page, 'People', person.email, true);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Give the role' }).click();
    await expect(page.getByText('Role Holder: given')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Members (1)' })).toBeVisible();
    await checkScreen(page, 'roles-members');

    await page.getByRole('button', { name: 'Take away from Role Holder' }).click();
    await expect(page.getByText('Role Holder: taken away')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Members (0)' })).toBeVisible();

    await pick(page, 'People', person.email, true);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Give the role' }).click();
    await expect(page.getByRole('tab', { name: 'Members (1)' })).toBeVisible();
    await page.getByRole('button', { name: 'Delete' }).click();
    await pick(page, 'Role that takes them', `${name} copy`);
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await expect(page).toHaveURL(/\/admin\/roles$/);
    await expect(page.getByRole('link', { name, exact: true })).toHaveCount(0);
    await expect(page.getByRole('link', { name: `${name} copy` })).toBeVisible();
  });

  test('UI-28 ROL-06 a built-in role reads as text, and only its rule of the second factor can be changed', async () => {
    const page = admin;
    await page.goto('/admin/roles');
    await page.getByRole('link', { name: 'admin', exact: true }).click();
    await expect(page.getByText('A built-in role.', { exact: false })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Role name' })).toHaveCount(0);
    await expect(page.getByRole('checkbox', { name: 'View people', exact: true })).toHaveCount(0);
    await expect(page.getByRole('listitem').filter({ hasText: /^View people$/ })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Its members must use a second factor' })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0);
    await expectNoCodes(page, ['users.read', 'users.manage']);
    await checkScreen(page, 'roles-built-in');
  });
});

const siteName = (page: Page) => page.getByRole('textbox', { name: 'Site name' });

const group = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Groups of settings' }).getByRole('button', { name: new RegExp(`^${name}`) });

/** The main colour that a page is drawn with. */
const primary = (on: Page): Promise<string> =>
  on.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bk-color-primary').trim());

/** Takes a stored value away, which the screen asks about first. */
async function resetSiteName(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Reset Site name' }).click();
  await page.getByRole('dialog', { name: 'Reset Site name?' }).getByRole('button', { name: 'Reset' }).click();
  await expect(siteName(page)).toHaveValue('BieberKit');
}

test.describe('UI-29 the settings screen', () => {
  test('UI-29 SET-03 the changes of the page are saved together, kept, and reset to the default', async () => {
    const page = admin;
    await page.goto('/admin/');
    await menu(page).getByRole('menuitem', { name: 'Settings' }).click();
    await expect(page).toHaveURL(/\/admin\/settings$/);
    await expect(siteName(page)).toHaveValue('BieberKit');
    // One group at a time, chosen at the side; the first is open.
    await expect(page.getByRole('heading', { level: 2, name: 'Appearance' })).toBeVisible();
    await expect(group(page, 'Appearance')).toHaveAttribute('aria-current', 'page');
    await group(page, 'Security').click();
    await expect(page).toHaveURL(/tab=security/);
    await expect(page.getByRole('heading', { level: 2, name: 'Security' })).toBeVisible();
    await expect(siteName(page)).toHaveCount(0);
    await group(page, 'Appearance').click();
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Reset Site name' })).toHaveCount(0);
    await expectNoCodes(page, ['settings.site.name', 'settings.site.locale']);
    await checkScreen(page, 'settings');
    await siteName(page).fill('Screens site');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await page.reload();
    await expect(siteName(page)).toHaveValue('Screens site');
    await resetSiteName(page);
  });

  test('UI-29 POL-05 a value that would lock the person out is refused with its reason, and the others are saved', async () => {
    const page = admin;
    await page.goto('/admin/settings');
    const networks = page.getByRole('textbox', { name: 'Allowed networks for restricted roles' });
    await siteName(page).fill('Saved beside a refusal');
    // A change waits in its group while another is open, and the group says so.
    await expect(group(page, 'Appearance')).toContainText('not saved yet');
    await group(page, 'Security').click();
    await expect(page.getByRole('spinbutton', { name: 'Idle timeout (minutes)' })).toBeVisible();
    await networks.fill('203.0.113.0/24');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'lock you out' })).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: 'was not saved' })).toHaveCount(0);
    await expect(page.getByRole('alert').filter({ hasText: '1 settings were not saved' })).toBeVisible();
    await expect(group(page, 'Security')).toContainText('refused');
    // What was refused stays as it was typed, and the other change is stored.
    await expect(networks).toHaveValue('203.0.113.0/24');
    await checkScreen(page, 'settings-refused');
    await page.getByRole('button', { name: 'Discard' }).click();
    await expect(networks).toHaveValue('');
    await group(page, 'Appearance').click();
    await expect(siteName(page)).toHaveValue('Saved beside a refusal');
    await resetSiteName(page);
  });

  test('UI-29 SET-05 a setting is found from any group, says where its value comes from, and takes its kind of control', async () => {
    const page = admin;
    await page.goto('/admin/settings');
    await page.getByRole('searchbox', { name: 'Find a setting' }).fill('invitation');
    const days = page.getByRole('region', { name: 'Days that an invitation lasts' });
    await expect(days).toContainText('Default');
    await expect(days).toContainText('From 1 to 30.');
    await expect(siteName(page)).toHaveCount(0);
    await days.getByRole('spinbutton').fill('9');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(days).toContainText('Set by an administrator');
    await days.getByRole('button', { name: 'Reset Days that an invitation lasts' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Reset' }).click();
    await expect(days).toContainText('Default');
    await page.getByRole('searchbox', { name: 'Find a setting' }).fill('no such thing');
    await expect(page.getByText('No setting matches')).toBeVisible();
    await group(page, 'Files').click();
    await expect(page.getByRole('combobox', { name: 'Types of file that may be uploaded' })).toBeVisible();
    await expect(page.getByRole('spinbutton', { name: 'Largest file (MB)' })).toHaveValue('25');
    await checkScreen(page, 'settings-files');
  });

  test('UI-33 UI-06 the name and the colour that are saved show at once and on the sign in, and a reset takes them away', async ({
    browser,
  }) => {
    const page = admin;
    await page.goto('/admin/settings');
    const before = await primary(page);
    await siteName(page).fill('Acme Works');
    await page.getByRole('textbox', { name: 'Main colour' }).fill('#0a7d55');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.locator('.bk-rail-brand')).toContainText('Acme Works');
    await expect(page).toHaveTitle('Acme Works');
    await expect.poll(() => primary(page)).toBe('#0a7d55');
    const stranger = await browserOf(browser);
    try {
      await stranger.goto('/admin/');
      await expect(stranger.locator('.bk-login-brand')).toContainText('Acme Works');
      await expect.poll(() => primary(stranger)).toBe('#0a7d55');
    } finally {
      await stranger.context().close();
    }
    await page.getByRole('button', { name: 'Reset Main colour' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Reset' }).click();
    await expect.poll(() => primary(page)).toBe(before);
    await resetSiteName(page);
    await expect(page.locator('.bk-rail-brand')).not.toContainText('Acme Works');
  });

  test('UI-33 a logo that is uploaded and a sentence by language show at once and on the sign in, and a reset takes them away', async ({
    browser,
  }) => {
    const page = admin;
    await page.goto('/admin/settings');
    const logo = page.getByRole('region', { name: 'Logo', exact: true });
    // A kind of file that the setting cannot hold is told why, and nothing is chosen.
    await logo
      .locator('input[type=file]')
      .setInputFiles({ name: 'x.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') });
    await expect(logo.getByText('Choose a PNG, JPEG, WebP or SVG file.')).toBeVisible();
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="32"><rect width="120" height="32" fill="#0a7d55"/></svg>';
    await logo
      .locator('input[type=file]')
      .setInputFiles({ name: 'logo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg) });
    await expect(logo.getByText(/Picture uploaded/)).toBeVisible();
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==',
      'base64',
    );
    await page
      .getByRole('region', { name: 'Favicon', exact: true })
      .locator('input[type=file]')
      .setInputFiles({ name: 'icon.png', mimeType: 'image/png', buffer: png });
    const tagline = page.getByRole('region', { name: 'Tagline', exact: true });
    await tagline.getByRole('textbox', { name: 'English' }).fill('Run the shop, calmly');
    await checkScreen(page, 'settings-appearance');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.locator('.bk-rail-brand img')).toHaveAttribute('src', /^\/api\/v1\/settings\/look\/logo\?v=/);
    const stranger = await browserOf(browser);
    try {
      await stranger.goto('/admin/');
      await expect(stranger.locator('.bk-login-brand img')).toHaveAttribute(
        'src',
        /^\/api\/v1\/settings\/look\/logo\?v=/,
      );
      await expect(stranger.locator('.bk-tagline')).toHaveText('Run the shop, calmly');
    } finally {
      await stranger.context().close();
    }
    await expect(page.locator('link[rel~="icon"][href^="/api/v1/settings/look/favicon?v="]')).toHaveCount(1);
    for (const name of ['Logo', 'Favicon', 'Tagline']) {
      await page.getByRole('button', { name: `Reset ${name}` }).click();
      await page
        .getByRole('dialog', { name: `Reset ${name}?` })
        .getByRole('button', { name: 'Reset' })
        .click();
    }
    await expect(page.getByRole('button', { name: 'Reset Logo' })).toHaveCount(0);
    await expect(page.locator('.bk-rail-brand img')).not.toHaveAttribute('src', /^data:/);
    await expect(page.locator('link[rel~="icon"][href^="/api/v1/settings/look/favicon"]')).toHaveCount(0);
  });

  test('UI-29 CFG-05 the system page says what the server runs on without a secret, and tries the mail', async () => {
    const page = admin;
    await page.goto('/admin/');
    await menu(page).getByRole('menuitem', { name: 'System status' }).click();
    await expect(page).toHaveURL(/\/admin\/system$/);
    const services = page.getByRole('table', { name: 'Services' });
    await expect(services.getByRole('row', { name: /Database sqlite Working/ })).toBeVisible();
    await expect(services.getByRole('row', { name: /Email log Working/ })).toBeVisible();
    await page.getByRole('searchbox', { name: 'Find a variable' }).fill('DATABASE_URL');
    const url = page.getByRole('table', { name: 'Configuration' }).getByRole('row', { name: /^DATABASE_URL/ });
    await expect(url).toContainText('Secret: not shown');
    await expect(url).not.toContainText('bk-e2e');
    await page.getByRole('button', { name: 'Send a test email' }).click();
    await expect(
      page.getByRole('alert').filter({ hasText: 'A test email was sent to admin@example.com.' }),
    ).toBeVisible();
    await page.getByRole('searchbox', { name: 'Find a variable' }).fill('');
    await checkScreen(page, 'system');
  });

  test('UI-29 OPS-03 the settings are exported, and a file is shown before it is imported', async () => {
    const page = admin;
    await page.goto('/admin/settings');
    const saved = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    expect((await saved).suggestedFilename()).toBe('settings.json');
    await page.getByRole('button', { name: 'Import', exact: true }).click();
    await page.getByLabel('Choose a file').setInputFiles({
      name: 'settings.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ settings: [{ key: 'settings.site.name', value: 'Imported site' }] })),
    });
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('cell', { name: 'added' })).toBeVisible();
    // The review names the setting, not its key.
    await expect(dialog.getByRole('cell', { name: 'Site name' })).toBeVisible();
    await checkScreen(page, 'settings-import');
    await dialog.getByRole('button', { name: 'Apply' }).click();
    await expect(siteName(page)).toHaveValue('Imported site');
    await resetSiteName(page);
  });
});

const bell = (page: Page) => page.getByRole('button', { name: /^Inbox, / });

test.describe('UI-30 the notification screens', () => {
  test.describe.configure({ timeout: 60_000 });
  const title = `Screens message ${randomUUID().slice(0, 8)}`;

  test('UI-30 NTF-06 a message is sent to a person, who sees the count in the header', async () => {
    const page = admin;
    await page.goto('/admin/');
    // Sending has no page and no entry of its own: it is a button of the list of what was sent.
    await expect(menu(page).getByRole('menuitem', { name: 'Send a notification' })).toHaveCount(0);
    await menu(page).getByRole('menuitem', { name: 'Sent notifications', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/notifications\/notifications$/);
    await page.getByRole('button', { name: 'Send a notification' }).click();
    const sending = page.getByRole('dialog', { name: 'Send a notification' });
    await pick(page, 'To', 'admin@example.com', true);
    // The next field closes the list of the people. Escape would close the window.
    await sending.getByLabel('Title').click();
    await sending.getByLabel('Title').fill(title);
    await sending.getByLabel('Message').fill('Sent by the browser test.');
    // The link and the category are under "More".
    await sending.getByText('More', { exact: true }).click();
    await sending.getByLabel('Link').fill('https://example.com/news');
    await expect(sending.getByRole('figure', { name: 'What they get' })).toContainText(title);
    await checkScreen(page, 'notifications-send');
    await sending.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.getByText(/^Sent\./)).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // The list is read again, so what was just sent is in it.
    await expect(page.getByRole('cell', { name: title, exact: true })).toBeVisible();
    // The recipient is said by name, which the users plugin gives for the ids of the page, and no id is on the screen (UI-39).
    const mine = page.getByRole('row').filter({ has: page.getByRole('cell', { name: title, exact: true }) });
    await expect(mine.getByRole('cell', { name: 'Administrator', exact: true })).toBeVisible();
    const anId = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
    await expect(page.getByRole('main')).not.toContainText(anId);
    await mine.getByRole('link', { name: title }).click();
    // The record cannot be changed, so it is read: under its own name, with no field to fill in (UI-03).
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await expect(page.getByRole('main').getByRole('textbox')).toHaveCount(0);
    await expect(page.getByRole('main').getByText('Administrator', { exact: true })).toBeVisible();
    await expect(page.getByRole('main')).not.toContainText(anId);
    await checkScreen(page, 'notifications-record');
  });

  test('UI-30 NTF-01 to NTF-03 the inbox shows it, it is marked as read and deleted', async () => {
    const page = admin;
    await page.goto('/admin/');
    // A second one, so that one can be marked by itself and the rest all at once.
    const found = await callApi(page, 'GET', '/api/v1/users/users?q=admin@example.com');
    const people: unknown = Reflect.get(Object(found.body), 'data');
    const me = String(Reflect.get(Object(Array.isArray(people) ? people[0] : undefined), 'id'));
    await callApi(page, 'POST', '/api/v1/notifications/send', {
      to: [me],
      title: 'Another one',
      level: 'warning',
      channels: ['in-app'],
    });
    await page.reload();
    await expect(bell(page)).not.toHaveAccessibleName('Inbox, 0 unread');
    // The bell shows the last ones, and leads to the inbox.
    await bell(page).click();
    await expect(page.getByRole('menuitem', { name: new RegExp(title) })).toBeVisible();
    await page.getByRole('menuitem', { name: 'Open the inbox' }).click();
    await expect(page).toHaveURL(/\/admin\/inbox$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Inbox' })).toBeVisible();
    await expect(page.getByRole('list', { name: 'Inbox' }).getByText(title)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open the link' }).first()).toHaveAttribute(
      'href',
      'https://example.com/news',
    );
    await checkScreen(page, 'notifications-inbox');
    await page.getByRole('button', { name: `Mark as read: ${title}` }).click();
    await expect(page.getByRole('button', { name: `Mark as read: ${title}` })).toHaveCount(0);
    await page.getByRole('button', { name: 'Mark all as read' }).click();
    await expect(bell(page)).toHaveAccessibleName('Inbox, 0 unread');
    await expect(page.getByRole('button', { name: 'Mark all as read' })).toHaveCount(0);
    await page.getByRole('button', { name: `Delete: ${title}` }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('button', { name: `Delete: ${title}` })).toHaveCount(0);
  });

  test('UI-30 NTF-04 a choice of what is received is kept', async () => {
    const page = admin;
    await page.goto('/admin/inbox');
    await page.getByRole('tab', { name: 'Preferences' }).click();
    const choice = page.getByRole('switch', { name: 'General, By email' });
    await expect(choice).toBeChecked();
    await checkScreen(page, 'notifications-preferences');
    await choice.click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await page.reload();
    await expect(choice).not.toBeChecked();
    await choice.click();
    await expect(choice).toBeChecked();
  });
});

const note = (type: string, filename: string) => ({ name: filename, mimeType: type, buffer: Buffer.from('hello') });

async function textOfDownload(download: Download): Promise<string> {
  return readFileSync(await download.path(), 'utf8');
}

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

type Uploaded = Parameters<ReturnType<Page['getByLabel']>['setInputFiles']>[0];

/** Uploads through the window that the button of the page opens, where the access of the new files is chosen. */
async function upload(page: Page, files: Uploaded, access: 'Private' | 'Public' = 'Private'): Promise<void> {
  await page.getByRole('button', { name: 'Upload files', exact: true }).click();
  const opened = page.getByRole('dialog', { name: 'Upload files' });
  await opened.getByRole('radio', { name: new RegExp(`^${access}`) }).check();
  await opened.getByLabel('Choose files').setInputFiles(files);
  await expect(opened).toHaveCount(0);
}

/** A choice of the menu of a folder, which its button at `within` opens. */
async function onFolder(within: Locator, folder: string, choice: string): Promise<void> {
  await within.getByRole('button', { name: `Actions of the folder ${folder}` }).click();
  await within.page().getByRole('menuitem', { name: choice }).click();
}

/** The question that the admin asks before something is deleted, by its title. */
async function confirmDelete(page: Page, title: string): Promise<void> {
  await page.getByRole('dialog', { name: title }).getByRole('button', { name: 'Delete' }).click();
}

test.describe('UI-31 the media screen', () => {
  test.describe.configure({ timeout: 90_000 });

  test('UI-31 MED-02 a picture goes to the local disk and is shown, private by its signed address and public by its own', async () => {
    const page = admin;
    for (const access of ['private', 'public']) {
      const picture = `${access}-${randomUUID().slice(0, 8)}.png`;
      await page.goto('/admin/media');
      await upload(
        page,
        { name: picture, mimeType: 'image/png', buffer: PIXEL },
        access === 'public' ? 'Public' : 'Private',
      );
      // The grid shows the picture itself, by the address that one call gave for the whole page.
      const tile = page.getByRole('list', { name: 'Files' }).getByRole('listitem').filter({ hasText: picture });
      await expect.poll(() => tile.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1);
      await page.getByRole('button', { name: picture, exact: true }).click();
      const shown = page.getByRole('dialog', { name: picture }).getByRole('img', { name: picture });
      await expect(shown).toBeVisible();
      // The browser really loaded the picture, under the policy of the admin.
      await expect.poll(() => shown.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1);
      const source = (await shown.getAttribute('src')) ?? '';
      expect(source).toMatch(access === 'public' ? /\/_storage\/public\/[^?]+$/ : /\/_storage\/private\/[^?]+\?.*sig=/);
      await page.getByRole('dialog', { name: picture }).getByRole('button', { name: 'Delete' }).click();
      await confirmDelete(page, `Delete “${picture}”?`);
      await expect(page.getByRole('button', { name: picture, exact: true })).toHaveCount(0);
    }
  });

  const folder = `Screens ${randomUUID().slice(0, 8)}`;
  const name = `notes-${randomUUID().slice(0, 8)}.txt`;

  test('UI-31 MED-03 to MED-07 limits, folders, upload, description, moving and deleting', async () => {
    const page = admin;
    const sent: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'POST' && request.url().endsWith('/api/v1/media/media')) sent.push(request.url());
    });
    await page.goto('/admin/');
    await menu(page).getByRole('menuitem', { name: 'Media' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Media' })).toBeVisible();
    await page.getByRole('button', { name: 'Upload files', exact: true }).click();
    const limits = page.getByRole('dialog', { name: 'Upload files' });
    await expect(limits.getByText('Up to 25.0 MB a file.', { exact: false })).toBeVisible();
    await checkScreen(page, 'media-upload');
    await limits.getByRole('button', { name: 'Close' }).click();
    await page.getByRole('button', { name: 'New folder' }).click();
    await page.getByLabel('Folder name').fill(folder);
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
    await page.getByRole('button', { name: `Open the folder ${folder}` }).click();
    await expect(page).toHaveURL(/folder=/);
    await expect(page.getByText('No files here')).toBeVisible();

    // A type that the project does not take is not sent.
    await upload(page, note('application/x-msdownload', 'tool.exe'));
    await expect(page.getByRole('alert').filter({ hasText: 'This type of file is not allowed' })).toBeVisible();
    expect(sent).toEqual([]);
    // The local disk of this project takes the bytes at a URL that it signed (ADR 0044).
    await upload(page, note('text/plain', name));
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    await expect(page.getByRole('progressbar', { name: `Progress of ${name}` })).toHaveAttribute(
      'aria-valuenow',
      '100',
    );
    await expect(page.getByRole('alert')).toHaveCount(0);
    await page.getByRole('button', { name: 'Close the list of uploads' }).click();
    await expectNoCodes(page, ['text/plain', 'media.read']);
    await checkScreen(page, 'media-folder');
    await page.reload();
    const way = page.getByRole('navigation', { name: 'Folder', exact: true });
    await expect(way.getByRole('button', { name: folder, exact: true })).toBeVisible();

    await page.getByRole('button', { name, exact: true }).click();
    const drawer = page.getByRole('dialog', { name });
    await drawer.getByLabel('Alternative text').fill('Notes of the test');
    await drawer.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await checkScreen(page, 'media-file');
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await drawer.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByText('The link was copied')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/_storage\//);
    const saving = page.waitForEvent('download');
    await drawer.getByRole('button', { name: 'Download' }).click();
    expect(await textOfDownload(await saving)).toBe('hello');
    await drawer.getByRole('button', { name: 'Move' }).click();
    await page.getByRole('button', { name: 'Move here' }).click();
    await expect(page.getByText('The file was moved')).toBeVisible();
    await drawer.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByText('No files here')).toBeVisible();

    await onFolder(way, folder, 'Delete folder');
    await confirmDelete(page, `Delete the folder “${folder}”?`);
    await expect(page.getByRole('button', { name: `Open the folder ${folder}` })).toHaveCount(0);
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('dialog', { name }).getByLabel('Alternative text')).toHaveValue('Notes of the test');
    await page.getByRole('dialog', { name }).getByRole('button', { name: 'Delete' }).click();
    await confirmDelete(page, `Delete “${name}”?`);
    await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);
  });

  test('UI-31 several files are chosen in the grid or the list and deleted at once', async () => {
    const page = admin;
    const names = [`a-${randomUUID().slice(0, 8)}.txt`, `b-${randomUUID().slice(0, 8)}.txt`];
    await page.goto('/admin/media');
    await upload(
      page,
      names.map((file) => note('text/plain', file)),
    );
    for (const file of names) await expect(page.getByRole('button', { name: file, exact: true })).toBeVisible();
    await page.getByRole('checkbox', { name: `Choose ${names[0] ?? ''}` }).check();
    await page.getByRole('checkbox', { name: `Choose ${names[1] ?? ''}` }).check();
    await checkScreen(page, 'media-chosen');
    // The list keeps the choice, and is kept by the browser.
    await page.getByTitle('List').click();
    await expect(page.getByRole('group', { name: '2 selected' })).toBeVisible();
    await checkScreen(page, 'media-list');
    await page.getByRole('group', { name: '2 selected' }).getByRole('button', { name: 'Delete' }).click();
    await confirmDelete(page, 'Delete 2 files?');
    for (const file of names) await expect(page.getByRole('button', { name: file, exact: true })).toHaveCount(0);
    await page.reload();
    await expect(page.locator('label', { has: page.getByTitle('List') })).toHaveClass(/selected/);
    await page.getByTitle('Grid').click();
  });

  test('UI-31 MED-05 MED-06 folders are a tree, and folders and files are moved by their menu or by dragging', async () => {
    const page = admin;
    const mark = randomUUID().slice(0, 6);
    const [shelf, box] = [`Shelf ${mark}`, `Box ${mark}`];
    const made = await callApi(page, 'POST', '/api/v1/media/folders', { name: shelf });
    const shelfId = String(Reflect.get(Object(Reflect.get(Object(made.body), 'data')), 'id'));
    await callApi(page, 'POST', '/api/v1/media/folders', { name: `Inner ${mark}`, parentId: shelfId });
    await callApi(page, 'POST', '/api/v1/media/folders', { name: box });
    await page.goto('/admin/media');
    await upload(page, [note('text/plain', `b-${mark}.txt`), note('text/plain', `a-${mark}.txt`)]);
    await expect(page.getByRole('button', { name: `a-${mark}.txt`, exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close the list of uploads' }).click();

    // A branch of the tree opens and closes where it is, with no folder opened.
    const tree = page.getByRole('navigation', { name: 'Folders', exact: true });
    await tree.getByRole('button', { name: `Show the folders in ${shelf}` }).click();
    await expect(tree.getByRole('button', { name: `Inner ${mark}`, exact: true })).toBeVisible();
    await tree.getByRole('button', { name: `Hide the folders in ${shelf}` }).click();
    await expect(tree.getByRole('button', { name: `Inner ${mark}`, exact: true })).toHaveCount(0);

    // A folder goes into another by its menu, which offers no place inside itself.
    await onFolder(tree, box, 'Move folder');
    const moving = page.getByRole('dialog', { name: 'Move folder' });
    await expect(moving.getByRole('button', { name: box, exact: true })).toHaveCount(0);
    await moving.getByRole('button', { name: shelf, exact: true }).click();
    await moving.getByRole('button', { name: 'Move here' }).click();
    await expect(page.getByText('The folder was moved')).toBeVisible();
    await expect(tree.getByRole('button', { name: box, exact: true })).toHaveCount(0);
    await tree.getByRole('button', { name: `Show the folders in ${shelf}` }).click();
    await expect(tree.getByRole('button', { name: box, exact: true })).toBeVisible();

    // Files are ordered by name, and one is dragged onto a folder.
    await pick(page, 'Order', 'Name');
    const files = page.getByRole('list', { name: 'Files' }).getByRole('listitem').filter({ hasText: mark });
    await expect(files.first()).toContainText(`a-${mark}.txt`);
    await files.first().dragTo(tree.getByRole('button', { name: shelf, exact: true }));
    await expect(page.getByText('The file was moved')).toBeVisible();
    await page.getByRole('button', { name: `Open the folder ${shelf}` }).click();
    await expect(page.getByRole('button', { name: `a-${mark}.txt`, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: `Open the folder ${box}` })).toBeVisible();
    await checkScreen(page, 'media-tree');

    // The files that are in no folder.
    await tree.getByRole('button', { name: 'Not in a folder' }).click();
    await expect(page.getByRole('button', { name: `b-${mark}.txt`, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: `a-${mark}.txt`, exact: true })).toHaveCount(0);

    // On a phone the tree is in a drawer.
    await page.setViewportSize({ width: 360, height: 740 });
    await page.getByRole('button', { name: 'Folders', exact: true }).click();
    const drawn = page.getByRole('dialog', { name: 'Folders' });
    await drawn.getByRole('button', { name: shelf, exact: true }).click();
    await expect(drawn).toHaveCount(0);
    await expect(page.getByRole('button', { name: `a-${mark}.txt`, exact: true })).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });
  });
});

test.describe('UI-32 the audit log screen', () => {
  // Several screens, each checked at both widths and both palettes.
  test.describe.configure({ timeout: 60_000 });
  const reason = `Screens hold ${randomUUID().slice(0, 8)}`;

  test('UI-32 AUD-02 to AUD-04 entries read as sentences, are filtered, opened and exported', async () => {
    const page = admin;
    // Entries of its own: a setting that is saved and reset.
    await callApi(page, 'PUT', '/api/v1/settings/settings/settings.site.name', { value: 'Audited' });
    await callApi(page, 'DELETE', '/api/v1/settings/settings/settings.site.name', {});
    await page.goto('/admin/');
    await menu(page).getByRole('menuitem', { name: 'Audit log' }).click();
    await expect(page).toHaveURL(/\/admin\/audit-log$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Audit log' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Today' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Administrator reset a setting to its default' }).first(),
    ).toBeVisible();

    await pick(page, 'Kind of record', 'Setting', true);
    // A long list draws only what is in view, so the choice is typed for.
    await pick(page, 'Kind of action', 'Changed a setting', true);
    const changed = page.getByRole('button', { name: 'Administrator changed a setting' });
    await expect(page.getByRole('button', { name: 'Administrator reset a setting to its default' })).toHaveCount(0);
    await expect(changed.first()).toBeVisible();
    await expectNoCodes(page, ['settings.setting.updated', 'settings.Setting', 'settings.site.name']);
    await checkScreen(page, 'audit-log-entries');

    const saved = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export' }).click();
    await page.getByRole('menuitem', { name: 'CSV, for a spreadsheet' }).click();
    const file = await saved;
    expect(file.suggestedFilename()).toMatch(/\.csv$/);
    // The export has the filters of the list.
    expect(file.url()).toContain('entity=settings.Setting');

    await changed.first().click();
    const detail = page.getByRole('dialog', { name: 'Entry' });
    await expect(detail.getByText('Administrator changed a setting')).toBeVisible();
    await expect(detail.getByRole('columnheader', { name: 'Before' })).toBeVisible();
    await expect(detail.getByRole('cell', { name: 'Audited' })).toBeVisible();
    await checkScreen(page, 'audit-log-entry');
  });

  test('UI-32 AUD-05 a hold is placed and released', async () => {
    const page = admin;
    await page.goto('/admin/audit-log');
    await page.getByRole('tab', { name: 'Holds' }).click();
    await page.getByRole('button', { name: 'Place a hold' }).click();
    const drawer = page.getByRole('dialog');
    await pick(page, 'Kind of record', 'Role');
    await drawer.getByLabel('Reason').fill(reason);
    await drawer.getByRole('button', { name: 'Place a hold' }).click();
    await expect(page.getByRole('cell', { name: reason, exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Entries about: Role' }).first()).toBeVisible();
    await checkScreen(page, 'audit-log-holds');
    await page.getByRole('button', { name: `Release: ${reason}` }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Release' }).click();
    await expect(page.getByRole('cell', { name: reason, exact: true })).toHaveCount(0);
  });
});

const csvUpload = (name: string, lines: readonly string[]) => ({
  name,
  mimeType: 'text/csv',
  buffer: Buffer.from(`${lines.join('\r\n')}\r\n`),
});

async function openPeopleImport(page: Page) {
  await page.goto('/admin/users');
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  return page.getByRole('dialog', { name: 'Import Users' });
}

test.describe('IO-02 IO-06 the import of people', () => {
  // The worker reads the file, checks every row and writes them, and each step is checked at both widths and both palettes.
  test.describe.configure({ timeout: 90_000 });
  const prefix = `Import ${randomUUID().slice(0, 8)}`;
  const emails = [`ann-${randomUUID()}@example.com`, `bo-${randomUUID()}@example.com`];
  test('IO-02 a file is mapped, checked and imported, and the rows that fail come back as a file', async () => {
    const page = admin;
    const window = await openPeopleImport(page);
    await expect(window.getByLabel('Choose a file')).toBeAttached();
    await checkScreen(page, 'import-file');
    await window
      .getByLabel('Choose a file')
      .setInputFiles(
        csvUpload('people.csv', [
          'Name,Email',
          `${prefix} Ann,${emails[0] ?? ''}`,
          `${prefix} Bo,${emails[1] ?? ''}`,
          `${prefix} Wrong,no address`,
        ]),
      );
    // The headers suggest their columns.
    await expect(window.getByText('File: people.csv. Rows: 3.')).toBeVisible();
    await expect(window.getByRole('region', { name: 'First rows of the file' })).toContainText(`${prefix} Ann`);
    await checkScreen(page, 'import-columns');
    await window.getByRole('button', { name: 'Check the file' }).click();
    await expect(window.getByText('Rows that can be imported: 2')).toBeVisible();
    await expect(window.getByText('Rows that cannot be imported: 1')).toBeVisible();
    await expect(window.getByRole('listitem').filter({ hasText: 'Row 4' })).toContainText('Email');
    await checkScreen(page, 'import-result');
    const saving = page.waitForEvent('download');
    await window.getByRole('button', { name: 'Download the failed rows' }).click();
    const failed = readFileSync(await (await saving).path(), 'utf8');
    expect(failed).toContain('Name,Email,Error');
    expect(failed).toContain(`${prefix} Wrong`);
    expect(failed).not.toContain(`${prefix} Ann`);
    await window.getByRole('button', { name: 'Import the rows (2)' }).click();
    await expect(window.getByText('The import is done.')).toBeVisible();
    await expect(window.getByText('Added: 2')).toBeVisible();
    await expect(window.getByText('New people get their invitation')).toBeVisible();
    await checkScreen(page, 'import-done');
    await window.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('searchbox', { name: 'Search by name or email' }).fill(prefix);
    await expect(page.getByRole('link', { name: `${prefix} Ann` })).toBeVisible();
    await expect(page.getByRole('link', { name: `${prefix} Bo` })).toBeVisible();
  });

  test('IO-01 IO-03 an exported Excel file comes back in, and the people who are there are left as they are', async () => {
    const page = admin;
    await page.goto('/admin/users');
    await page.getByRole('searchbox', { name: 'Search by name or email' }).fill(prefix);
    await expect(page.getByRole('link', { name: `${prefix} Bo` })).toBeVisible();
    // The search is applied after the person stops typing: the others leave the list when it is.
    await expect(page.getByRole('link', { name: 'Administrator' })).toHaveCount(0);
    const exported = await exportFile(page, 'Excel');
    const path = await exported.path();
    await page.getByRole('dialog', { name: 'Export' }).getByRole('button', { name: 'Done' }).click();
    const window = await openPeopleImport(page);
    await window.getByLabel('Choose a file').setInputFiles({
      name: 'people.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: readFileSync(path),
    });
    await expect(window.getByRole('radio', { name: 'Leave it as it is' })).toBeChecked();
    await window.getByRole('button', { name: 'Check the file' }).click();
    await expect(window.getByText('Rows that can be imported: 2')).toBeVisible();
    await window.getByRole('button', { name: 'Import the rows (2)' }).click();
    await expect(window.getByText('Left as they were: 2')).toBeVisible();
    await expect(window.getByText('Added: 0')).toBeVisible();
    await window.getByRole('button', { name: 'Done' }).click();
  });

  test('IO-02 a window that is closed goes on where it was, and a file can be discarded', async () => {
    const page = admin;
    const window = await openPeopleImport(page);
    await window
      .getByLabel('Choose a file')
      .setInputFiles(csvUpload('later.csv', ['Name,Email', 'Later,later@example.com']));
    await expect(window.getByText('File: later.csv. Rows: 1.')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const again = await openPeopleImport(page);
    await expect(again.getByText('File: later.csv. Rows: 1.')).toBeVisible();
    await again.getByRole('button', { name: 'Discard this file' }).click();
    await expect(again.getByLabel('Choose a file')).toBeAttached();
    await page.keyboard.press('Escape');
  });

  test('IO-02 a file that cannot be read says so, and another may be chosen', async () => {
    const page = admin;
    const window = await openPeopleImport(page);
    await window
      .getByLabel('Choose a file')
      .setInputFiles({ name: 'photo.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-') });
    await expect(window.getByRole('alert')).toContainText('.csv or .xlsx');
    await window
      .getByLabel('Choose a file')
      .setInputFiles({ name: 'latin.csv', mimeType: 'text/csv', buffer: Buffer.from([0x4e, 0x0a, 0xe9, 0xff]) });
    await expect(window.getByRole('alert')).toContainText('cannot be read');
    await checkScreen(page, 'import-refused');
  });
});

/** The routes of the shell and of the base plugins that need no record. */
const EVERY_SCREEN: readonly string[] = [
  '/admin/',
  '/admin/users',
  '/admin/roles',
  '/admin/settings',
  '/admin/settings?tab=security',
  '/admin/settings?tab=media',
  '/admin/system',
  '/admin/audit-log',
  '/admin/audit-log?tab=holds',
  '/admin/inbox',
  '/admin/inbox?tab=preferences',
  '/admin/media',
  '/admin/notifications/notifications',
  '/admin/account',
  '/admin/account?tab=password',
  '/admin/account?tab=factor',
  '/admin/account?tab=sessions',
];

/** A key of the texts that reached the screen, such as `users.person.profile`. */
const SHOWN_KEY =
  /\b(?:users|roles|settings|media|notifications|audit-log|list|form|common|welcome|table|import|export)\.[a-z][A-Za-z-]*(?:\.[A-Za-z0-9-]+)*\b/g;

/** The addresses of people and the names of files, which look like keys and are not. */
const NOT_KEYS = /\S+@\S+|\b[\w-]+\.(?:csv|xlsx|txt|pdf|png|jpg|ndjson|json)\b/g;

test.describe('UI-05 every base screen in the other languages', () => {
  test.describe.configure({ timeout: 180_000 });

  test.afterAll(async () => {
    await admin.evaluate(() => window.localStorage.removeItem('bk-admin-language'));
    await admin.setViewportSize({ width: 1280, height: 800 });
  });

  for (const language of ['vi', 'zh']) {
    test(`UI-05 UI-06 in ${language} shows no key, says what it shows and fits 360 px`, async () => {
      const page = admin;
      await page.evaluate((value) => window.localStorage.setItem('bk-admin-language', value), language);
      for (const route of EVERY_SCREEN) {
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto(route);
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
        await page.waitForLoadState('networkidle');
        await settle(page);
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        const shown = (await page.getByRole('main').innerText()).replaceAll(NOT_KEYS, ' ');
        expect(shown.match(SHOWN_KEY) ?? [], `keys on ${route}`).toEqual([]);
        // The name that a screen reader says contains the text that is seen, in every language.
        const named = await new AxeBuilder({ page }).withRules(['label-content-name-mismatch']).analyze();
        expect(
          named.violations.flatMap((found) => found.nodes.map((node) => node.html)),
          `names on ${route}`,
        ).toEqual([]);
        await page.setViewportSize({ width: 360, height: 740 });
        await settle(page);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
          `${route} scrolls sideways`,
        ).toBeLessThanOrEqual(0);
      }
    });
  }
});
