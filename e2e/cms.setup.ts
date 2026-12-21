/**
 * BieberKit
 *
 * @file        e2e/cms.setup.ts
 * @description Signs into the generated CMS once so UI regressions do not exhaust account sign-in limits.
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

test('authenticate the CMS fixture', async ({ page }) => {
  await page.context().setExtraHTTPHeaders({ 'x-forwarded-for': '198.51.100.140' });
  await page.goto('/admin/');
  await page.getByLabel('Email', { exact: true }).fill('cms-ux@example.test');
  await page.getByLabel('Password', { exact: true }).fill('CMS-UX-Passw0rd!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome', exact: true })).toBeVisible();
  // The tests edit the shared article and leave without saving: the automatic save would keep what they typed.
  await page.evaluate(() => window.localStorage.setItem('bk-pages-autosave', 'off'));
  await page.context().storageState({ path: '/tmp/bieberkit-cms-ux-auth.json' });
});
