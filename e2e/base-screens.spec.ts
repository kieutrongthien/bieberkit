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
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';
import { callApi, settle, signIn } from './support.ts';

const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const PASSWORD = 'First-Passw0rd-of-a-person';

let addresses = 0;
/** An address of its own for each browser, so that the limit of sign ins is not shared. */
const nextAddress = (): string => `198.51.100.${String(100 + (addresses += 1))}`;

async function browserOf(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': nextAddress() } });
  return context.newPage();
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
  // A button that was just clicked keeps its hover color, which is of the theme and not of this screen.
  await page.mouse.move(0, 0);
  for (const view of views) {
    await page.setViewportSize({ width: view.width, height: view.height });
    await page.emulateMedia({ colorScheme: view.scheme, reducedMotion: 'reduce' });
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
    await expect(page.getByRole('heading', { level: 2, name: 'Screens Person' })).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/users\?user=/);

    await page.getByRole('link', { name: 'All people' }).click();
    await page.getByRole('searchbox', { name: 'Search by name or email' }).fill(email);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('link', { name: 'Screens Person' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Administrator' })).toHaveCount(0);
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
    await page.getByRole('tooltip').getByRole('button', { name: 'Delete' }).click();
    await expect(page).toHaveURL(/\/admin\/users$/);
    await page.getByRole('searchbox', { name: 'Search by name or email' }).fill(email);
    await page.keyboard.press('Enter');
    await expect(page.getByText('Nobody matches.')).toBeVisible();
  });
});
