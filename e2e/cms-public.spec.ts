/**
 * BieberKit
 *
 * @file        e2e/cms-public.spec.ts
 * @description Checks the generated CMS public site across desktop and mobile.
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
import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { callApi, makeRow } from './support.ts';

const publicOrigin = 'http://127.0.0.1:4411';

async function signIn(page: Page): Promise<void> {
  await page.goto('/admin/');
  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();
}

async function expectPublicLayout(page: Page, home: string): Promise<void> {
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.getByRole('main')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByRole('contentinfo').getByRole('link')).toHaveAttribute('href', home);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth),
  );
}

test.describe('CMS-UX-08 public documents without JavaScript', () => {
  test.use({
    javaScriptEnabled: false,
    storageState: { cookies: [], origins: [] },
    viewport: { width: 360, height: 800 },
  });

  test('home serves real content with keyboard access and no client bundle', async ({ page }) => {
    const response = await page.goto(publicOrigin + '/en/');
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Welcome');
    await expectPublicLayout(page, '/en/');
    await expect(page.locator('script[src], script[type="module"]')).toHaveCount(0);

    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
  });

  test('missing content keeps its 404 and localized home navigation', async ({ page }) => {
    const response = await page.goto(publicOrigin + '/vi/missing');
    expect(response?.status()).toBe(404);
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Không tìm thấy trang');
    await expectPublicLayout(page, '/vi/');
  });

  test('article content and its themed quote are readable without JavaScript', async ({ page }) => {
    const response = await page.goto(publicOrigin + '/en/sample-post');
    expect(response?.status()).toBe(200);
    await expectPublicLayout(page, '/en/');
    await expect(page.getByRole('main').locator('blockquote')).toBeVisible();
    await expect(page.locator('script[src], script[type="module"]')).toHaveCount(0);
  });
});

const forms = [
  { kind: 'contact', title: 'Contact' },
  { kind: 'newsletter', title: 'Newsletter' },
  { kind: 'lead', title: 'Request information' },
] as const;

test('wide content keeps table semantics and fits the mobile and desktop layouts', async ({ page }) => {
  await signIn(page);

  const publications = '/api/v1/pages/publications';
  const publication = await makeRow(page, publications, { kind: 'page' });
  const id = publication['id'];
  if (typeof id !== 'string') throw new Error('Expected the publication ID.');
  const slug = 'wide-content-' + id.toLowerCase();
  const columns = Array.from({ length: 8 }, (_, index) => [{ text: 'Column ' + (index + 1) }]);
  const draft = await callApi(page, 'PUT', publications + '/' + id + '/drafts/en', {
    title: 'Wide content',
    slug,
    document: {
      version: 1,
      blocks: [
        { type: 'table', header: true, rows: [columns, columns] },
        {
          type: 'gallery',
          images: [
            { alt: 'Gallery image A', src: '/image-a.svg' },
            { alt: 'Gallery image B', src: '/image-b.svg' },
          ],
        },
      ],
    },
  });
  expect(draft.status, JSON.stringify(draft.body)).toBe(200);
  const published = await callApi(page, 'POST', publications + '/' + id + '/publish/en');
  expect(published.status, JSON.stringify(published.body)).toBe(200);

  await page.route('**/image-*.svg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" /></svg>',
    }),
  );
  const response = await page.goto(publicOrigin + '/en/' + slug);
  expect(response?.status()).toBe(200);

  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await expectPublicLayout(page, '/en/');
    const table = page.getByRole('table');
    await expect(table.getByRole('columnheader')).toHaveCount(8);
    for (const name of ['Gallery image A', 'Gallery image B']) {
      const image = page.getByRole('img', { name });
      await image.scrollIntoViewIfNeeded();
      await expect(image).toBeVisible();
      await expect
        .poll(() => image.evaluate((element) => (element instanceof HTMLImageElement ? element.naturalWidth : 0)))
        .toBe(1280);
      expect((await image.boundingBox())?.width).toBeLessThan(width);
    }
  }
});

test('maintenance keeps its retry response and renders localized chrome without scripts', async ({ browser, page }) => {
  await signIn(page);
  const setting = '/api/v1/settings/settings/settings.site.maintenance';
  const publicPage = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 360, height: 800 } });
  try {
    const enabled = await callApi(page, 'PUT', setting, { value: true });
    expect(enabled.status, JSON.stringify(enabled.body)).toBe(200);
    const path = publicOrigin + '/zh/';
    await expect.poll(async () => (await publicPage.request.get(path)).status()).toBe(503);
    const response = await publicPage.goto(path);
    expect(response?.status()).toBe(503);
    expect(response?.headers()['retry-after']).toBe('300');
    expect(response?.headers()['cache-control']).toBe('private, no-store');
    await expect(publicPage.getByRole('heading', { level: 1 })).toHaveText('站点正在维护');
    await expectPublicLayout(publicPage, '/zh/');
    await expect(publicPage.locator('script')).toHaveCount(0);
    for (const href of await publicPage
      .locator('link[rel="stylesheet"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')))) {
      if (href === null) throw new Error('Expected a stylesheet URL.');
      expect((await publicPage.request.get(new URL(href, path).href)).status()).toBe(200);
    }
  } finally {
    const disabled = await callApi(page, 'PUT', setting, { value: false });
    expect(disabled.status, JSON.stringify(disabled.body)).toBe(200);
    await expect.poll(async () => (await publicPage.request.get(publicOrigin + '/en/')).status()).toBe(200);
    await publicPage.close();
  }
});

test.describe('anonymous public forms', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  for (const { kind, title } of forms) {
    test(`${kind} fits at 360px, retains input on failure and clears it after retry`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      const url = publicOrigin + '/en/forms/' + kind;
      const response = await page.goto(url);
      expect(response?.status()).toBe(200);
      expect(response?.headers()['cache-control']).toContain('no-store');
      await expectPublicLayout(page, '/en/');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);

      await page.route('**/api/v1/site/forms/' + kind, (route) =>
        route.fulfill({ status: 500, json: { error: { code: 'BK_INTERNAL' } } }),
      );
      const email = page.getByRole('textbox', { name: /Email/ });
      await email.fill(`${kind}@example.com`);
      if (kind !== 'newsletter') await page.getByRole('textbox', { name: /Name/ }).fill('CMS Reader');
      if (kind === 'contact') await page.getByRole('textbox', { name: /Message/ }).fill('Please send the details.');

      const submit = page.getByRole('button', { name: 'Submit' });
      await submit.click();
      await expect(page.getByRole('status')).toContainText('Please try again');
      await expect(email).toHaveValue(`${kind}@example.com`);
      if (kind !== 'newsletter') await expect(page.getByRole('textbox', { name: /Name/ })).toHaveValue('CMS Reader');
      if (kind === 'contact') {
        await expect(page.getByRole('textbox', { name: /Message/ })).toHaveValue('Please send the details.');
      }

      await page.unroute('**/api/v1/site/forms/' + kind);
      await page.route('**/api/v1/site/forms/' + kind, async (route) => {
        const requestUrl = new URL(route.request().url());
        const submission = await route.fetch({ url: new URL(requestUrl.pathname, 'http://127.0.0.1:4410').href });
        expect(submission.status()).toBe(202);
        await route.fulfill({ response: submission });
      });
      await submit.click();
      await expect(page.getByRole('status')).toContainText('Thank you');
      await expect(email).toHaveValue('');
    });
  }
});

test('CMS-UX-08 localized draft previews keep the theme, keyboard navigation and privacy', async ({ page }) => {
  await page.goto('/admin/');
  const row = await makeRow(page, '/api/v1/pages/publications', { kind: 'page' });
  const id = row['id'];
  if (typeof id !== 'string') throw new Error('Expected publication ID.');
  const root = '/api/v1/pages/publications/' + id;
  expect(
    (
      await callApi(page, 'PUT', root + '/drafts/vi', {
        title: 'Bản xem trước',
        document: { version: 1, blocks: [{ type: 'paragraph', content: [{ text: 'Nội dung riêng tư' }] }] },
      })
    ).status,
  ).toBe(200);
  const preview = await callApi(page, 'POST', root + '/preview/vi');
  const data =
    typeof preview.body === 'object' && preview.body !== null && 'data' in preview.body ? preview.body.data : undefined;
  if (typeof data !== 'object' || data === null || !('url' in data) || typeof data.url !== 'string')
    throw new Error('Expected preview URL.');
  const reply = await page.goto(data.url);
  expect(reply?.status()).toBe(200);
  expect(reply?.headers()['cache-control']).toBe('private, no-store');
  expect(reply?.headers()['referrer-policy']).toBe('no-referrer');
  expect(reply?.headers()['x-robots-tag']).toBe('noindex, nofollow');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bản xem trước');
  await expectPublicLayout(page, '/vi/');
  await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(2);
  await expect(page.locator('script[src],script[type="module"]')).toHaveCount(0);
});

test('CMS-UX-08 an unavailable preview keeps its own status, privacy and site navigation', async ({ page }) => {
  const url = publicOrigin + '/preview';
  const response = await page.goto(url);
  expect(response?.status()).toBe(404);
  expect(response?.headers()['cache-control']).toBe('private, no-store');
  expect(response?.headers()['referrer-policy']).toBe('no-referrer');
  expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Preview unavailable');
  await expectPublicLayout(page, '/en/');
  await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(2);
  await expect(page.locator('script')).toHaveCount(0);
  const head = await page.request.head(url);
  expect(head.status()).toBe(404);
  expect(await head.body()).toHaveLength(0);
});

test.describe('CMS-UX-08 public accessibility across languages and widths', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  for (const width of [1440, 360]) {
    test(`public forms and errors meet AA at ${width}px in all bundled languages`, async ({ page }, testInfo) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width, height: 900 });
      for (const locale of ['en', 'vi', 'zh']) {
        for (const route of ['forms/contact', 'forms/newsletter', 'forms/lead', 'missing']) {
          await page.goto(publicOrigin + '/' + locale + '/' + route);
          await expectPublicLayout(page, '/' + locale + '/');
          await expect(page.locator('html')).toHaveAttribute('lang', locale);
          const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
          expect(scan.violations, locale + '/' + route).toEqual([]);
          await page.screenshot({
            path: testInfo.outputPath(`${locale}-${route.replaceAll('/', '-')}-${width}.png`),
            fullPage: true,
          });
        }
      }
    });
  }
});
