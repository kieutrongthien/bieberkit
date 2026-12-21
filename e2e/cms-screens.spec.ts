/**
 * BieberKit
 *
 * @file        e2e/cms-screens.spec.ts
 * @description Exercises CMS screen consistency, unsaved changes and mobile accessibility against the real project.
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

import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { makeRow, settle } from './support.ts';

async function signIn(page: Page, address: string): Promise<void> {
  await page.context().setExtraHTTPHeaders({ 'x-forwarded-for': address });
  await page.goto('/admin/');
  await expect(page.getByRole('heading', { name: 'Welcome', exact: true })).toBeVisible();
}

test('CMS-UX-06 UI-17 changing a menu warns before route navigation and preserves cancelled input', async ({
  page,
}) => {
  await signIn(page, '198.51.100.171');
  await page.goto('/admin/site-menus');
  const label = page.getByLabel('Link label', { exact: true }).first();
  await label.fill('Unsaved menu label');
  const asked: string[] = [];
  page.on('dialog', async (dialog) => {
    asked.push(dialog.message());
    await dialog.dismiss();
  });
  await page
    .getByRole('navigation', { name: 'Main menu' })
    .getByRole('menuitem', { name: 'Categories', exact: true })
    .click();
  await expect(page).toHaveURL(/site-menus/);
  expect(asked).toEqual(['You have unsaved changes. Leave this page?']);
  await expect(label).toHaveValue('Unsaved menu label');
  await expect(page.getByRole('group', { name: 'You have unsaved changes' })).toBeVisible();
});

test('CMS-UX-05 UI-17 cancelling a changed category form asks before dropping the name', async ({ page }) => {
  await signIn(page, '198.51.100.172');
  await page.goto('/admin/categories');
  await page.getByRole('button', { name: /New category/i }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill('Category not saved');
  const asked: string[] = [];
  page.on('dialog', async (question) => {
    asked.push(question.message());
    await question.dismiss();
  });
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(asked).toEqual(['You have unsaved changes. Leave this page?']);
  await expect(dialog.getByLabel('Name', { exact: true })).toHaveValue('Category not saved');
});

for (const mode of ['light', 'dark'] as const) {
  for (const width of [1440, 360]) {
    test(`CMS-UX-01 UI-07 UI-16 CMS screens in ${mode} at ${width}px have one heading, no overflow and AA contrast`, async ({
      page,
    }, testInfo) => {
      test.setTimeout(90_000);
      await page.addInitScript((appearance) => localStorage.setItem('bk-admin-appearance', appearance), mode);
      await page.setViewportSize({ width, height: 900 });
      await signIn(page, `198.51.100.${175 + (mode === 'dark' ? 2 : 0) + (width === 360 ? 1 : 0)}`);
      for (const language of ['en', 'vi', 'zh']) {
        await page.evaluate((value) => localStorage.setItem('bk-admin-language', value), language);
        for (const route of ['publications', 'categories', 'tags', 'site-menus', 'site-seo', 'site-redirects']) {
          await page.goto('/admin/' + route);
          await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
          await expect(page.locator('html')).toHaveAttribute('data-theme', mode);
          await settle(page);
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
            route,
          ).toBe(0);
          const result = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
            .analyze();
          expect(result.violations, route).toEqual([]);
          await expect(page.getByText(/^(pages|menus|seo|redirects)\.[a-zA-Z]/)).toHaveCount(0);
          await page.screenshot({
            path: testInfo.outputPath(`${route}-${language}-${mode}-${width}.png`),
            fullPage: true,
          });
        }
      }
    });
  }
}

test('CMS-UX-05 a failed conflict reload preserves the unsaved taxonomy form', async ({ page }) => {
  await signIn(page, '198.51.100.181');
  const api = '/api/v1/categories/categories';
  const row = await makeRow(page, api, { name: 'Reload safety', slug: 'reload-safety' });
  const id = row['id'];
  if (typeof id !== 'string') throw new Error('Expected category ID.');
  await page.goto('/admin/categories');
  await page.getByRole('button', { name: 'Reload safety', exact: true }).click();
  const modal = page.getByRole('dialog');
  const name = modal.getByLabel('Name', { exact: true });
  await name.fill('Unsaved after conflict');
  await page.route('**' + api + '/' + id, async (route) => {
    if (route.request().method() === 'PATCH')
      await route.fulfill({
        status: 412,
        json: { code: 'PRECONDITION_FAILED', detail: 'Changed elsewhere', fix: 'Reload the latest version.' },
      });
    else
      await route.fulfill({
        status: 503,
        json: { code: 'TEMPORARY', detail: 'Reload unavailable', fix: 'Try again later.' },
      });
  });
  await modal.getByRole('button', { name: 'Save', exact: true }).click();
  const reload = modal.getByRole('button', { name: 'Reload latest version', exact: true });
  await expect(reload).toBeVisible();
  page.once('dialog', (question) => void question.accept());
  await reload.click();
  await expect(modal.getByRole('alert').filter({ hasText: 'Reload unavailable' })).toBeVisible({ timeout: 15_000 });
  await expect(name).toHaveValue('Unsaved after conflict');
  await expect(reload).toBeVisible();
  await expect(modal.getByRole('group', { name: 'You have unsaved changes' })).toBeVisible();
});

test('CMS-UX-06 cancelling an SEO target change keeps the current preview title', async ({ page }) => {
  await signIn(page, '198.51.100.182');
  await page.goto('/admin/site-seo');
  const picker = page.getByRole('combobox', { name: 'Published content', exact: true });
  await picker.click();
  await page
    .locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)')
    .getByTitle('Your first article', { exact: true })
    .click();
  const preview = page.locator('figure.bk-preview');
  await expect(preview).toContainText('Your first article');
  await page.getByLabel('Description', { exact: true }).fill('Keep this SEO draft');
  await picker.fill('No publication matches these words');
  const dropdown = page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)');
  await expect(dropdown).toContainText('No published content matches.');
  await expect(dropdown.getByTitle('Your first article', { exact: true })).toHaveCount(0);
  await picker.fill('');
  await expect(dropdown.getByTitle('Welcome to your CMS', { exact: true })).toBeVisible();
  page.once('dialog', (question) => void question.dismiss());
  await page
    .locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)')
    .getByTitle('Welcome to your CMS', { exact: true })
    .click();
  await expect(page).toHaveURL(/slug=sample-post/);
  await expect(preview).toContainText('Your first article');
  await expect(preview).not.toContainText('Welcome to your CMS');
  await expect(page.getByLabel('Description', { exact: true })).toHaveValue('Keep this SEO draft');
});

test('CMS-UX-01 the closed menu of a phone does not stretch the page, and a long menu name wraps on a wide screen', async ({
  page,
}) => {
  await signIn(page, '198.51.100.183');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin/publications');
  await expect(page.getByRole('heading', { name: 'Publications' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(1500);

  await page.setViewportSize({ width: 1440, height: 900 });
  const labels = page.locator('.bk-rail .ant-menu-title-content');
  const cut = await labels.evaluateAll((nodes) => nodes.filter((node) => node.scrollWidth > node.clientWidth).length);
  expect(cut).toBe(0);
});

test('CMS-UX-01 an address that no screen has is told in the language of the admin, with a way back', async ({
  page,
}) => {
  await signIn(page, '198.51.100.184');
  await page.goto('/admin/nothing-is-here');
  await expect(page.getByText('This page was not found', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Go to the start' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome', exact: true })).toBeVisible();
});
