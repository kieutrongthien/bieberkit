/**
 * BieberKit
 *
 * @file        e2e/frame.spec.ts
 * @description Browser tests of the frame: the light default, the choice of appearance, and the header on a phone (UI-06, UI-24).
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
import { contrastRatio } from '../packages/tokens/src/contrast.ts';
import { expectPalette, settle, signIn } from './support.ts';

// One sign in for the file: the sign in route limits how often an address may try.
test.describe.configure({ mode: 'serial' });
let page: Page;
test.beforeAll(async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    colorScheme: 'dark',
    extraHTTPHeaders: { 'x-forwarded-for': '198.51.100.201' },
  });
  page = await context.newPage();
  await signIn(page);
});
test.afterAll(async () => {
  await page.context().close();
});

async function choose(name: string): Promise<void> {
  await page.getByRole('button', { name: /Account menu/ }).click();
  await page.getByRole('menuitem', { name, exact: name === 'System' }).click();
}

test('UI-06 the admin opens light, also where the system is dark', async () => {
  await expectPalette(page, 'light');
});

test('UI-06 UI-24 a person chooses Dark, System and Light in the menu of the account, and a reload keeps the choice', async () => {
  await choose('Dark');
  await expectPalette(page, 'dark');
  await page.reload();
  await expectPalette(page, 'dark');

  await choose('System');
  await page.emulateMedia({ colorScheme: 'light' });
  await expectPalette(page, 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectPalette(page, 'dark');

  await choose('Light');
  await page.reload();
  await expectPalette(page, 'light');
});

const rgbToHex = (rgb: string): string =>
  (rgb.match(/\d+/g) ?? []).map((part) => Number(part).toString(16).padStart(2, '0')).join('');

test('UI-07 the selected rail link keeps AA contrast while the appearance changes', async () => {
  await page.goto('/admin/users');
  const selected = page.getByRole('navigation', { name: 'Main menu' }).getByRole('link', { name: 'Users' });
  await expect(selected).toHaveAttribute('aria-current', 'page');
  for (const name of ['Dark', 'Light'] as const) {
    await page.getByRole('button', { name: /Account menu/ }).click();
    const choice = page.getByRole('menuitem', { name });
    const palette = name === 'Dark' ? 'dark' : 'light';
    const samples = await choice.evaluate(async (option, expectedTheme) => {
      const link = document.querySelector('.bk-rail a[aria-current="page"]');
      const row = link?.closest('[role="menuitem"]');
      if (!(option instanceof HTMLElement) || !link || !row) throw new Error('The selected menu entry is missing.');
      const colors: [string, string][] = [];
      option.click();
      do {
        await new Promise(requestAnimationFrame);
        colors.push([getComputedStyle(link).color, getComputedStyle(row).backgroundColor]);
      } while (
        document.documentElement.dataset.theme !== expectedTheme ||
        row.getAnimations({ subtree: true }).length > 0
      );
      return colors;
    }, palette);
    for (const [text, background] of samples) {
      expect(
        contrastRatio(rgbToHex(text), rgbToHex(background)),
        `${name}: ${text} on ${background}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('UI-24 the header has no select of the language: it is in the menu of the account, with the appearance', async () => {
  await expect(page.getByRole('banner').getByRole('combobox')).toHaveCount(0);
  await page.getByRole('button', { name: /Account menu/ }).click();
  for (const name of ['English', 'Tiếng Việt', 'Light', 'Dark', 'System', 'Sign out'])
    await expect(page.getByRole('menuitem', { name, exact: name === 'System' })).toBeVisible();
  await page.keyboard.press('Escape');
});

test('UI-16 at 360 px the header is one row with the account in it, and nothing scrolls sideways', async () => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await settle(page);
  const header = page.getByRole('banner');
  expect((await header.boundingBox())?.height).toBeLessThanOrEqual(64);
  await expect(header.getByRole('button', { name: /Account menu/ })).toBeVisible();
  await expect(header.getByRole('button', { name: 'Go to a page' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
    0,
  );
  await page.setViewportSize({ width: 1280, height: 800 });
});

test('UI-16 a long title in the header of a phone ends inside the header', async () => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/admin/notifications/notifications');
  const place = page.getByRole('navigation', { name: 'Where you are' });
  const title = place.getByRole('link', { name: 'Sent notifications' });
  await expect(title).toBeVisible();
  await settle(page);
  const [room, drawn] = [await place.boundingBox(), await title.boundingBox()];
  expect((drawn?.x ?? 0) + (drawn?.width ?? 0)).toBeLessThanOrEqual((room?.x ?? 0) + (room?.width ?? 0) + 1);
  // The link is the box that is cut, so the browser draws the "…" at its end.
  expect(await title.evaluate((link) => getComputedStyle(link).textOverflow)).toBe('ellipsis');
  expect(await title.evaluate((link) => link.scrollWidth > link.clientWidth)).toBe(true);
  await page.setViewportSize({ width: 1280, height: 800 });
});

test('UI-24 the menu of the base plugins is in the order of the blank template (section 12)', async () => {
  await page.goto('/admin/');
  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Main menu' });
  await expect(nav.getByRole('link', { name: 'Users' })).toBeVisible();
  const texts = await nav.locator('.ant-menu-item-group-title, .ant-menu-item a').allInnerTexts();
  // What the project adds comes first, then the groups of the base plugins, each with its entries in order. An entry that the
  // project or another plugin adds to one of these groups is not part of the order of the template.
  const groups = new Map<string, string[]>();
  let group = 'project';
  for (const text of texts) {
    if (['People', 'Content', 'System'].includes(text)) group = text;
    else groups.set(group, [...(groups.get(group) ?? []), text]);
  }
  expect([...groups.keys()].filter((name) => name !== 'project')).toEqual(['People', 'Content', 'System']);
  expect(groups.get('People')).toEqual(['Users', 'Roles']);
  expect(groups.get('Content')?.filter((name) => ['Media', 'Sent notifications', 'Inbox'].includes(name))).toEqual([
    'Media',
    'Sent notifications',
    'Inbox',
  ]);
  expect(groups.get('System')).toEqual(['Settings', 'System status', 'Audit log']);
});
