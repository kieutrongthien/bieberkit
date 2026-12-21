/**
 * BieberKit
 *
 * @file        e2e/cms-editor.spec.ts
 * @description Verifies the shared content editor in the seeded CMS admin.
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
import type { Locator, Page } from '@playwright/test';
import { recordOf, settle } from './support.ts';

const words = (text: string): number => Number(/^(\d+) words/.exec(text)?.[1]);

let page: Page;

test.beforeAll(async ({ browser }, { project, workerIndex }) => {
  const context = await browser.newContext({
    ...(project.use.baseURL === undefined ? {} : { baseURL: project.use.baseURL }),
    storageState: '/tmp/bieberkit-cms-ux-auth.json',
    extraHTTPHeaders: { 'x-forwarded-for': `198.51.100.${String(40 + workerIndex)}` },
  });
  page = await context.newPage();
  await page.goto('/admin/');
  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();
});

test.afterEach(async () => {
  await page.unrouteAll({ behavior: 'wait' });
});

test.afterAll(async () => {
  await page?.context().close();
});

async function openArticle(): Promise<Locator> {
  await page.goto('/admin/publications');
  const title = page.getByText('Your first article', { exact: true });
  const titleLink = page.getByRole('link', { name: 'Your first article', exact: true });
  await expect(title).toBeVisible();
  const entry = title.locator('xpath=ancestor::*[self::tr or self::article or self::li][1]');
  if (await titleLink.isVisible()) await titleLink.click();
  else await entry.getByRole('button', { name: /^(Edit|View)( Your first article)?$/i }).click();
  const editor = page.getByRole('textbox', { name: 'Content', exact: true });
  await expect(editor).toBeVisible();
  return editor;
}

async function selectFirstWord(editor: Locator): Promise<void> {
  await editor.locator('p').first().click();
  await editor.press('Home');
  for (let character = 0; character < 'Each'.length; character++) await editor.press('Shift+ArrowRight');
}

test('CMS-UX-04 formatting follows selected text and the current heading', async () => {
  const editor = await openArticle();
  const bold = page.getByRole('button', { name: 'Bold', exact: true });
  await selectFirstWord(editor);
  await expect(bold).toHaveAttribute('aria-pressed', 'false');
  await bold.click();
  await expect(editor.locator('strong')).toHaveText('Each');
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  await editor.locator('blockquote p').click();
  await expect(bold).toHaveAttribute('aria-pressed', 'false');

  const heading = page.getByRole('combobox', { name: 'Heading' });
  await editor.locator('p').first().click();
  await heading.click();
  await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)').getByTitle('Heading 2').click();
  await expect(editor.getByRole('heading', { level: 2 })).toHaveText('Each language has its own draft, title and URL.');
  const formatting = page.getByRole('group', { name: 'Formatting', exact: true });
  await expect(formatting.getByText('Heading 2', { exact: true })).toBeVisible();
  await editor.locator('blockquote p').click();
  await expect(formatting.getByText('Paragraph', { exact: true })).toBeVisible();
});

test('CMS-UX-04 the count of words and characters is right when the editor opens and follows what is typed', async () => {
  const editor = await openArticle();
  const count = page.locator('.bk-editor-status');
  const before = await count.innerText();
  expect(words(before)).toBeGreaterThan(0);
  await editor.locator('p').first().click();
  await editor.press('End');
  await page.keyboard.type(' plus three words');
  await expect.poll(async () => words(await count.innerText())).toBe(words(before) + 3);
});

test('CMS-UX-03 the language of the content is picked from a list that names each language, and the side column holds publish and address', async () => {
  await openArticle();
  const language = page.getByRole('combobox', { name: 'Content language', exact: true });
  await expect(language).toHaveValue('en');
  await expect(page.locator('.bk-editor-language .bk-language-name')).toHaveText('English');
  await language.click();
  const list = page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)');
  await expect(list.getByText(/^vi\s+·\s+Vietnamese$/)).toBeVisible();
  const aside = page.locator('.bk-editor-aside');
  await expect(aside.getByRole('region', { name: 'Preview and publish' })).toBeVisible();
  await expect(aside.getByLabel('Public address', { exact: true })).toBeVisible();
});

test('CMS-UX-04 undo and redo restore the edited document', async () => {
  const editor = await openArticle();
  const undo = page.getByRole('button', { name: 'Undo', exact: true });
  const redo = page.getByRole('button', { name: 'Redo', exact: true });
  await expect(undo).toBeDisabled();
  await expect(redo).toBeDisabled();

  await editor.locator('p').first().click();
  await editor.press('End');
  await page.keyboard.insertText(' A history entry.');
  await expect(editor).toContainText('A history entry.');
  await undo.click();
  await expect(editor).not.toContainText('A history entry.');
  await expect(undo).toBeDisabled();
  await redo.click();
  await expect(editor).toContainText('A history entry.');
  await expect(redo).toBeDisabled();
});

test('CMS-UX-04 an empty editor accepts focus across the writing surface on a phone', async () => {
  const editor = await openArticle();
  const desktop = page.viewportSize();
  await page.setViewportSize({ width: 360, height: 860 });
  try {
    await editor.press('Control+a');
    await editor.press('Backspace');
    await expect(editor).toHaveText('');
    await page.getByLabel('Title', { exact: true }).focus();
    const bounds = await editor.boundingBox();
    expect(bounds?.height).toBeGreaterThanOrEqual(120);
    if (bounds === null) throw new Error('The writing surface has no bounds.');
    await editor.click({ position: { x: bounds.width / 2, y: bounds.height - 12 } });
    await expect(editor).toBeFocused();
    await page.keyboard.insertText('Writing on a phone');
    await expect(editor).toHaveText('Writing on a phone');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  } finally {
    if (desktop !== null) await page.setViewportSize(desktop);
  }
});

test('CMS-UX-03 and CMS-UX-04 an invalid document blocks draft saves', async () => {
  const editor = await openArticle();
  const title = page.getByLabel('Title', { exact: true });
  await title.fill('Draft with an invalid document');
  const save = page.getByRole('button', { name: /^Save(?: draft)?$/ });
  await expect(save).toBeEnabled();
  let saves = 0;
  await page.route('**/api/v1/pages/publications/*/drafts/*', async (route) => {
    if (route.request().method() === 'PUT') {
      saves++;
      await route.abort();
    } else await route.continue();
  });

  await editor.locator('p').first().click();
  await editor.press('Home');
  // A content text run can hold at most 20,000 characters.
  await page.keyboard.insertText('x'.repeat(20_001));
  await expect(page.getByRole('alert').filter({ hasText: /check|correct the content/i })).toBeVisible();
  await expect(save).toBeDisabled();
  await title.press('Enter');
  await title.press('ControlOrMeta+s');
  expect(saves).toBe(0);

  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(save).toBeEnabled();
});

test('CMS-UX-04 a link dialog preserves the selection on cancel and applies the link in place', async () => {
  const editor = await openArticle();
  await selectFirstWord(editor);
  const link = page.getByRole('button', { name: 'Link', exact: true });
  await link.click();
  const dialog = page.getByRole('dialog', { name: 'Link' });
  await dialog.getByRole('textbox', { name: /link/i }).fill('/en/');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(editor).toBeFocused();
  await expect.poll(() => page.evaluate(() => window.getSelection()?.toString())).toBe('Each');
  await expect(editor.locator('a[href="/en/"]')).toHaveCount(0);

  await link.click();
  await dialog.getByRole('textbox', { name: /link/i }).fill('/en/');
  await dialog.getByRole('button', { name: 'OK', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(editor.locator('p').first().getByRole('link', { name: 'Each', exact: true })).toHaveAttribute(
    'href',
    '/en/',
  );
  await expect(editor).toBeFocused();
});

test('CMS-UX-04 read-only access blocks typing, paste and editing content atoms', async () => {
  await page.route('**/api/v1/_meta', async (route) => {
    const response = await route.fetch();
    const body = recordOf(await response.json());
    const permissions = body['permissions'];
    expect(Array.isArray(permissions)).toBe(true);
    if (Array.isArray(permissions))
      body['permissions'] = permissions.filter((permission) => permission !== 'pages.manage');
    await route.fulfill({ response, json: body });
  });

  const editor = await openArticle();
  await expect(page.getByLabel('Title', { exact: true })).toBeDisabled();
  const before = await editor.textContent();
  await expect.soft(editor).not.toBeEditable();
  await editor.locator('p').first().click();
  await page.keyboard.insertText('Unexpected edit');
  await editor.evaluate((element) => {
    const data = new DataTransfer();
    data.setData('text/plain', 'Unexpected paste');
    element.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data }));
  });
  await expect(editor).toHaveText(before ?? '');
  const atomEdit = editor.getByRole('button', { name: 'edit', exact: true });
  if ((await atomEdit.count()) > 0) await expect(atomEdit.first()).toBeDisabled();
});

test('CMS-UX-04 video validation explains the required address and title and preserves the insertion point', async () => {
  const editor = await openArticle();
  const first = editor.locator('p').first();
  await first.click();
  await editor.press('End');
  const insertVideo = async (): Promise<void> => {
    await page.getByRole('combobox', { name: 'Insert block', exact: true }).click();
    await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)').getByTitle('Video').click();
  };
  await insertVideo();
  const dialog = page.getByRole('dialog', { name: 'Video', exact: true });
  const address = dialog.getByRole('textbox', { name: 'Link', exact: true });
  await address.fill('/about');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(editor).toBeFocused();
  await expect
    .poll(() =>
      first.evaluate((paragraph) => {
        const selection = window.getSelection();
        return (
          selection?.isCollapsed &&
          paragraph.contains(selection.anchorNode) &&
          selection.anchorOffset === paragraph.textContent.length
        );
      }),
    )
    .toBe(true);

  await insertVideo();
  await address.fill('/about');
  await dialog.getByRole('textbox', { name: 'Title', exact: true }).fill('Editor demonstration');
  await dialog.getByRole('button', { name: 'OK', exact: true }).click();
  const error = dialog.getByRole('alert');
  for (const requirement of [/https/i, /YouTube/i, /Vimeo/i, /title/i]) await expect(error).toContainText(requirement);
  await address.fill('https://vimeo.com/76979871');
  await dialog.getByRole('button', { name: 'OK', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(first.locator('xpath=following-sibling::*[1]').locator('iframe')).toHaveAttribute(
    'title',
    'Editor demonstration',
  );
});

test('CMS-UX-04 saving from a block dialog preserves its unsent fields and does not save the outer draft', async () => {
  const editor = await openArticle();
  await page.getByLabel('Title', { exact: true }).fill('Dirty document');
  let saves = 0;
  await page.route('**/api/v1/pages/publications/*/drafts/*', async (route) => {
    if (route.request().method() === 'PUT') {
      saves++;
      await route.abort();
    } else await route.continue();
  });
  await page.getByRole('button', { name: 'Link', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Link', exact: true });
  const href = dialog.getByRole('textbox', { name: 'Link', exact: true });
  await href.fill('/en/unsent-link');
  await href.press('ControlOrMeta+s');
  await settle(page);
  await expect(dialog).toBeVisible();
  await expect(href).toHaveValue('/en/unsent-link');
  expect(saves).toBe(0);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(editor).toBeFocused();
  await editor.press('ControlOrMeta+s');
  await expect.poll(() => saves).toBe(1);
  await page.unroute('**/api/v1/pages/publications/*/drafts/*');
  await page.getByRole('button', { name: 'Discard', exact: true }).click();
});
