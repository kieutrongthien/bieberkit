/**
 * BieberKit
 *
 * @file        e2e/cms-consent.spec.ts
 * @description Checks public consent controls and persisted script choices across desktop and mobile.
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

const origin = 'http://127.0.0.1:4413';
const api = 'http://127.0.0.1:4410/api/v1/privacy/consent';

test.use({ storageState: { cookies: [], origins: [] } });

for (const { width, grant, denied } of [
  { width: 360, grant: 'analytics', denied: 'marketing' },
  { width: 1280, grant: 'marketing', denied: 'analytics' },
] as const) {
  test(`CMS-UX-08 consent is reachable and independently gates scripts at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route('**/api/v1/privacy/consent', async (route) => {
      const response = await route.fetch({ url: api });
      expect(response.status()).toBe(200);
      await route.fulfill({ response });
    });
    const requested: string[] = [];
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (path === '/analytics.js' || path === '/marketing.js') requested.push(path);
    });

    await page.goto(origin + '/en/');
    const panel = page.getByRole('complementary', { name: 'Privacy choices' });
    const accept = panel.getByRole('button', { name: 'Allow all' });
    const reject = panel.getByRole('button', { name: 'Reject optional scripts' });
    const preferences = panel.getByRole('button', { name: 'Privacy choices' });
    const allowedChoice = panel.getByRole('checkbox', { name: grant });
    const deniedChoice = panel.getByRole('checkbox', { name: denied });
    await expect(accept).toBeInViewport({ ratio: 1 });
    await expect(reject).toBeInViewport({ ratio: 1 });
    await expect(allowedChoice).not.toBeChecked();
    await expect(deniedChoice).not.toBeChecked();
    expect(requested).toEqual([]);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      results.violations.map((violation) => ({
        id: violation.id,
        targets: violation.nodes.map((node) => node.target),
      })),
    ).toEqual([]);

    await reject.click();
    await expect(preferences).toBeFocused();
    await preferences.click();
    await expect(panel.getByRole('heading')).toBeFocused();
    await allowedChoice.check();
    await panel.getByRole('button', { name: 'Save choices' }).click();
    await expect(preferences).toBeFocused();
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-' + grant, 'loaded');
    expect(requested).toEqual(['/' + grant + '.js']);

    await page.reload();
    await expect(html).toHaveAttribute('data-' + grant, 'loaded');
    expect(requested).toEqual(['/' + grant + '.js', '/' + grant + '.js']);
    await preferences.click();
    await expect(allowedChoice).toBeChecked();
    await expect(deniedChoice).not.toBeChecked();
    requested.length = 0;
    await Promise.all([page.waitForEvent('domcontentloaded'), reject.click()]);
    await expect(preferences).toBeEnabled();
    await expect(html).not.toHaveAttribute('data-' + grant, 'loaded');
    await preferences.click();
    await expect(allowedChoice).not.toBeChecked();
    await expect(deniedChoice).not.toBeChecked();
    expect(requested).toEqual([]);
  });
}
