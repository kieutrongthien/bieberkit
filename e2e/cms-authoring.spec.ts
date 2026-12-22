/**
 * BieberKit
 *
 * @file        e2e/cms-authoring.spec.ts
 * @description Exercises publication navigation and guards unsaved navigation in the CMS.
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
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { callApi, makeRow, recordOf, settle } from './support.ts';

const api = '/api/v1/pages/publications';
let admin: Page;
let publication: string;
let englishTitle: string;
let vietnameseTitle: string;

async function signIn(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/admin/');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();
}

test.beforeAll(async ({ browser }, worker) => {
  admin = await browser.newPage({
    baseURL: worker.project.use.baseURL ?? 'http://127.0.0.1:4410',
    storageState: worker.project.use.storageState ?? '/tmp/bieberkit-cms-ux-auth.json',
  });
  await admin.goto('/admin/');
  await expect(admin.getByRole('heading', { name: 'Welcome' })).toBeVisible();
  const row = await makeRow(admin, api, { kind: 'article' });
  if (typeof row['id'] !== 'string') throw new Error('Expected the publication ID.');
  publication = row['id'];
  englishTitle = 'Press Notebook ' + String(worker.workerIndex);
  vietnameseTitle = 'Sổ tay xuất bản ' + String(worker.workerIndex);
  const document = { version: 1, blocks: [{ type: 'paragraph', content: [{ text: 'Notebook entry' }] }] };
  expect(
    (
      await callApi(admin, 'PUT', api + '/' + publication + '/drafts/en', {
        title: englishTitle,
        document,
      })
    ).status,
  ).toBe(200);
  expect(
    (
      await callApi(admin, 'PUT', api + '/' + publication + '/drafts/vi', {
        title: vietnameseTitle,
        document,
      })
    ).status,
  ).toBe(200);
});

test.afterAll(async () => {
  await admin?.context().close();
});

test('CMS-UX-02 opens a localized result and keeps the filtered list in browser history', async () => {
  await admin.goto('/admin/publications?' + new URLSearchParams({ q: vietnameseTitle, kind: 'article', locale: 'vi' }));
  const result = admin.getByRole('link', { name: vietnameseTitle, exact: true });
  await expect(result).toBeVisible();
  await result.click();
  await expect(admin).toHaveURL(new RegExp('publication=' + publication));
  await expect(admin.getByRole('heading', { level: 1, name: vietnameseTitle, exact: true })).toBeVisible();
  const title = admin.getByRole('textbox', { name: 'Title', exact: true });
  await expect(title).toHaveValue(vietnameseTitle);
  await admin.reload();
  await expect(title).toHaveValue(vietnameseTitle);
  await admin.goBack();
  await expect(result).toBeVisible();
  expect(new URL(admin.url()).searchParams.get('q')).toBe(vietnameseTitle);
  expect(new URL(admin.url()).searchParams.get('kind')).toBe('article');
  expect(new URL(admin.url()).searchParams.get('locale')).toBe('vi');
});

test('CMS-UX-03 offers only the languages that the site serves, and the API refuses any other', async () => {
  const served = await callApi(admin, 'GET', '/api/v1/pages/locales');
  expect(served.status).toBe(200);
  expect(served.body).toEqual({ data: { default: 'en', supported: ['en', 'vi', 'zh'] } });
  await admin.goto(editorPath(publication, 'en'));
  await admin.getByRole('combobox', { name: 'Content language', exact: true }).click();
  const list = admin.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)');
  await expect(list.locator('.ant-select-item-option')).toHaveText([
    /^en\s+·\s+English$/,
    /^vi\s+·\s+Vietnamese$/,
    /^zh\s+·\s+Chinese$/,
  ]);
  await admin.keyboard.press('Escape');
  // A language outside the list would be saved, but the site would answer its address and its preview with "not found".
  const draft = { title: 'French draft', document: { version: 1, blocks: [] } };
  for (const [method, path, body] of [
    ['PUT', api + '/' + publication + '/drafts/fr', draft],
    ['POST', api + '/' + publication + '/preview/fr', undefined],
    ['POST', api + '/' + publication + '/publish/fr', undefined],
  ] as const) {
    const refused = await callApi(admin, method, path, body);
    expect({ path, status: refused.status, code: recordOf(refused.body)['code'] }).toEqual({
      path,
      status: 400,
      code: 'PUBLICATION_LOCALE_UNSUPPORTED',
    });
  }
  expect((await callApi(admin, 'GET', api + '/' + publication + '/drafts/fr')).status).toBe(404);
});

test('CMS-UX-03 says why another language is open when the address names one that the site does not serve', async () => {
  await admin.goto(editorPath(publication, 'fr'));
  await expect(admin.getByText('The site does not serve fr, so en is shown.')).toBeVisible();
  await expect(admin.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue(englishTitle);
  await admin.goto(editorPath(publication, 'vi'));
  await expect(admin.getByText(/The site does not serve/)).toHaveCount(0);
});

test('CMS-UX-03 cancels navigation from a dirty editor and preserves the title', async () => {
  await admin.goto('/admin/publications?locale=en');
  const publicationLink = admin.getByRole('link', { name: englishTitle, exact: true });
  const legacyEdit = admin
    .getByRole('row')
    .filter({
      has: admin
        .getByRole('cell', { name: vietnameseTitle, exact: true })
        .or(admin.getByRole('cell', { name: englishTitle, exact: true })),
    })
    .getByRole('button', { name: 'Edit', exact: true });
  await expect(publicationLink.or(legacyEdit)).toBeVisible();
  const hasPublicationLink = await publicationLink.isVisible();
  await (hasPublicationLink ? publicationLink : legacyEdit).click();

  const title = admin.getByRole('textbox', { name: 'Title', exact: true });
  await expect(title).toHaveValue(englishTitle);
  await title.fill('Unsaved notebook title');
  const confirmations: string[] = [];
  admin.once('dialog', (dialog) => {
    confirmations.push(dialog.message());
    void dialog.dismiss();
  });
  if (hasPublicationLink) {
    await admin.getByRole('combobox', { name: 'Content language', exact: true }).click();
    await admin
      .locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)')
      .getByText(/^vi\s+·\s+Vietnamese$/)
      .click();
  } else {
    await admin.getByRole('textbox', { name: 'Locale', exact: true }).fill('vi');
    await admin.getByRole('button', { name: 'Load translation' }).click();
  }
  await expect.poll(() => confirmations).toEqual([expect.stringMatching(/unsaved changes/i)]);
  await expect(title).toHaveValue('Unsaved notebook title');
  expect(new URL(admin.url()).searchParams.get('publication')).toBe(publication);
  expect(new URL(admin.url()).searchParams.get('locale')).toBe('en');

  admin.once('dialog', (dialog) => {
    confirmations.push(dialog.message());
    void dialog.dismiss();
  });
  await admin.getByRole('link', { name: 'All publications' }).click();
  await expect.poll(() => confirmations).toHaveLength(2);
  await expect(title).toHaveValue('Unsaved notebook title');
  await admin.getByRole('button', { name: 'Discard', exact: true }).click();
});

async function publicationTotal(): Promise<number> {
  const response = await callApi(admin, 'GET', api);
  expect(response.status).toBe(200);
  const total = recordOf(response.body)['total'];
  if (typeof total !== 'number') throw new Error('Expected the publication count.');
  return total;
}

function editorPath(id: string, locale: string): string {
  return '/admin/publications?' + new URLSearchParams({ publication: id, locale });
}

test('CMS-UX-02 creates on explicit submission and retries the first draft without creating duplicates', async () => {
  await admin.goto('/admin/publications?locale=en');
  const before = await publicationTotal();
  const add = admin.getByRole('button', { name: 'New publication', exact: true });
  const dialog = admin.getByRole('dialog', { name: 'New publication' });
  const create = dialog.getByRole('button', { name: 'Create draft' });

  await add.click();
  await create.click();
  await expect(dialog.getByText('Enter a title.', { exact: true })).toBeVisible();
  await expect(dialog.getByText('Choose page or article.', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
  expect(await publicationTotal()).toBe(before);

  const firstDraft = '**/api/v1/pages/publications/*/drafts/en';
  let attempts = 0;
  await admin.route(firstDraft, async (route) => {
    if (route.request().method() === 'PUT') {
      attempts += 1;
      if (attempts === 1) {
        await route.abort();
        return;
      }
    }
    await route.continue();
  });
  try {
    await add.click();
    const title = dialog.getByRole('textbox', { name: 'Title', exact: true });
    const createdTitle = 'First-draft retry ' + randomUUID();
    await title.fill(createdTitle);
    await dialog.getByRole('combobox', { name: 'Kind', exact: true }).click();
    await admin.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)').getByTitle('Article').click();
    await create.click();
    await expect(dialog.getByText('The publication was created. Try again to save its first draft.')).toBeVisible();
    await expect(title).toHaveValue(createdTitle);
    expect(await publicationTotal()).toBe(before + 1);

    await create.click();
    await expect(dialog).toBeHidden();
    await expect(admin.getByRole('heading', { level: 1, name: createdTitle })).toBeVisible();
    expect(attempts).toBe(2);
    expect(await publicationTotal()).toBe(before + 1);
  } finally {
    await admin.unroute(firstDraft);
  }
});

test('CMS-UX-03 offers to restore a local draft only for its person, record and language', async ({
  browser,
}, worker) => {
  const email = 'editor-' + randomUUID() + '@example.test';
  const password = 'Additional-Editor-Passw0rd!';
  const madeRole = await callApi(admin, 'POST', '/api/v1/roles/roles', {
    name: email,
    permissions: ['pages.read', 'pages.manage'],
  });
  expect(madeRole.status, JSON.stringify(madeRole.body)).toBe(201);
  const role = recordOf(madeRole.body)['id'];
  if (typeof role !== 'string') throw new Error('Expected the editor role ID.');
  const madeUser = await callApi(admin, 'POST', '/api/v1/users/users', {
    email,
    password,
    name: 'Draft isolation editor',
    roles: [role],
  });
  expect(madeUser.status, JSON.stringify(madeUser.body)).toBe(201);
  const other = await makeRow(admin, api, { kind: 'page' });
  if (typeof other['id'] !== 'string') throw new Error('Expected the other publication ID.');

  const current = editorPath(publication, 'en');
  await admin.goto(current);
  const title = admin.getByRole('textbox', { name: 'Title', exact: true });
  const restore = admin.getByRole('button', { name: 'Restore draft' });
  await expect(title).toHaveValue(englishTitle);
  await title.click();
  await title.fill('Draft for its owner');
  await expect(admin.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();
  const dialogTypes: string[] = [];
  admin.once('dialog', (dialog) => {
    dialogTypes.push(dialog.type());
    void dialog.accept();
  });
  await admin.reload();
  expect(dialogTypes).toEqual(['beforeunload']);
  await expect(restore).toBeVisible();
  await expect(title).toHaveValue(englishTitle);

  const { origins } = await admin.context().storageState();
  const another = await browser.newPage({
    baseURL: worker.project.use.baseURL ?? 'http://127.0.0.1:4410',
    storageState: { cookies: [], origins },
    extraHTTPHeaders: { 'x-forwarded-for': '203.0.113.33' },
  });
  try {
    await signIn(another, email, password);
    await another.goto(current);
    await expect(another.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue(englishTitle);
    await expect(another.getByRole('button', { name: 'Restore draft' })).toHaveCount(0);
  } finally {
    await another.context().close();
  }

  await admin.goto(editorPath(publication, 'vi'));
  await expect(title).toHaveValue(vietnameseTitle);
  await expect(restore).toHaveCount(0);
  await admin.goto(editorPath(other['id'], 'en'));
  await expect(title).toHaveValue('');
  await expect(restore).toHaveCount(0);
  await admin.goto(current);
  await restore.click();
  await expect(title).toHaveValue('Draft for its owner');
  await admin.getByRole('button', { name: 'Discard', exact: true }).click();
  await expect(title).toHaveValue(englishTitle);
  await admin.reload();
  await expect(restore).toHaveCount(0);
});

test('CMS-UX-03 preserves the title and edited content when a save fails', async () => {
  const draft = '**' + api + '/' + publication + '/drafts/en';
  await admin.goto(editorPath(publication, 'en'));
  const title = admin.getByRole('textbox', { name: 'Title', exact: true });
  const content = admin.getByRole('textbox', { name: 'Content', exact: true });
  await title.fill('Title kept after failure');
  await content.locator('p').first().click();
  await content.press('End');
  await admin.keyboard.insertText(' Text kept after failure.');
  let attempts = 0;
  const release = Promise.withResolvers<void>();
  await admin.route(draft, async (route) => {
    if (route.request().method() === 'PUT') {
      attempts++;
      await release.promise;
      await route.abort();
    } else await route.continue();
  });
  try {
    await admin.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(title).toBeDisabled();
    await expect(admin.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
    release.resolve();
    await expect(admin.getByRole('alert').filter({ hasText: 'The draft could not be saved.' })).toBeVisible();
    await expect(title).toHaveValue('Title kept after failure');
    await expect(content).toContainText('Text kept after failure.');
    await expect(admin.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();
    await admin.getByRole('button', { name: 'Save', exact: true }).click();
    await expect.poll(() => attempts).toBe(2);
    await admin.getByRole('button', { name: 'Discard', exact: true }).click();
    await expect(title).toHaveValue(englishTitle);
  } finally {
    release.resolve();
    await admin.unroute(draft);
  }
});

test('CMS-UX-03 reopening a cached editor loads the latest title and document', async () => {
  const { id } = await makeRow(admin, api, { kind: 'page' });
  if (typeof id !== 'string') throw new Error('Expected the publication ID.');
  const path = api + '/' + id + '/drafts/en';
  const original = 'Original ' + id;
  const latest = 'Revised ' + id;
  const save = (title: string) =>
    callApi(admin, 'PUT', path, {
      title,
      document: { version: 1, blocks: [{ type: 'paragraph', content: [{ text: title + ' body' }] }] },
    });
  expect((await save(original)).status).toBe(200);
  await admin.goto(editorPath(id, 'en'));
  const field = admin.getByLabel('Title', { exact: true });
  await expect(field).toHaveValue(original);
  await admin.getByRole('link', { name: 'All publications' }).click();
  const link = admin.getByRole('link', { name: original, exact: true });
  await expect(link).toBeVisible();
  expect((await save(latest)).status).toBe(200);
  await link.click();
  await expect(admin.getByRole('heading', { level: 1, name: latest, exact: true })).toBeVisible();
  await expect(field).toHaveValue(latest);
  await expect(admin.getByRole('textbox', { name: 'Content', exact: true })).toContainText(latest + ' body');
});

test('CMS-UX-03 restores the title and registered blocks of a local draft', async () => {
  const { id } = await makeRow(admin, api, { kind: 'page' });
  if (typeof id !== 'string') throw new Error('Expected the publication ID.');
  const document = { version: 1, blocks: [{ type: 'journal.card', data: { version: 1, blocks: [] } }] };
  const path = api + '/' + id + '/drafts/en';
  expect((await callApi(admin, 'PUT', path, { title: 'Journal', document })).status).toBe(200);
  await admin.goto(editorPath(id, 'en'));
  const card = admin.getByText('Registered journal card', { exact: true });
  await expect(card).toBeVisible();
  const field = admin.getByLabel('Title', { exact: true });
  await field.fill('Unsent journal');
  admin.once('dialog', (dialog) => void dialog.accept());
  await admin.reload();
  await admin.getByRole('button', { name: 'Restore draft' }).click({ timeout: 5000 });
  await expect(field).toHaveValue('Unsent journal');
  await expect(card).toBeVisible();
  await admin.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(admin.getByRole('button', { name: 'Discard', exact: true })).toBeHidden();
  expect((await callApi(admin, 'GET', path)).body).toMatchObject({ data: { title: 'Unsent journal', document } });
});

test('CMS-UX-03 posts a public comment only through its named action', async () => {
  const { id } = await makeRow(admin, api, { kind: 'article' });
  if (typeof id !== 'string') throw new Error('Expected the publication ID.');
  const path = api + '/' + id;
  expect(
    (
      await callApi(admin, 'PUT', path + '/drafts/en', {
        title: 'Public discussion ' + id,
        document: { version: 1, blocks: [] },
      })
    ).status,
  ).toBe(200);
  expect((await callApi(admin, 'POST', path + '/publish/en')).status).toBe(200);
  await admin.goto(editorPath(id, 'en'));
  const field = admin.getByLabel('Title', { exact: true });
  const body = admin.getByRole('textbox', { name: /^(?:\* )?Comment$/ });
  await field.fill('Private revision');
  await body.fill('Unfinished comment');
  await admin.getByRole('textbox', { name: 'Display name' }).press('Enter');
  const posted = () => callApi(admin, 'GET', path + '/comments/en');
  await body.press('ControlOrMeta+s');
  await settle(admin);
  expect((await posted()).body).toMatchObject({ data: [] });
  expect((await callApi(admin, 'GET', path + '/drafts/en')).body).toMatchObject({
    data: { title: 'Public discussion ' + id },
  });
  await field.press('ControlOrMeta+s');
  await expect(admin.getByRole('heading', { level: 1, name: 'Private revision' })).toBeVisible();
  expect((await posted()).body).toMatchObject({ data: [] });
  await expect(body).toHaveValue('Unfinished comment');
  const confirmations: string[] = [];
  admin.once('dialog', (dialog) => {
    confirmations.push(dialog.message());
    void dialog.dismiss();
  });
  await admin.getByRole('link', { name: 'All publications' }).click();
  expect(confirmations).toEqual([expect.stringMatching(/unsaved changes/i)]);
  await admin.getByRole('button', { name: 'Add public comment', exact: true }).click();
  await expect(body).toHaveValue('');
  expect((await posted()).body).toMatchObject({ data: [{ body: 'Unfinished comment' }] });
});

test('CMS-UX-03 confirms the translated title and language before publishing and shows the public URL', async () => {
  await admin.goto(editorPath(publication, 'vi'));
  await expect(admin.getByRole('heading', { level: 1, name: vietnameseTitle })).toBeVisible();
  const publish = admin
    .getByRole('region', { name: 'Preview and publish' })
    .getByRole('button', { name: 'Publish', exact: true });
  const dialog = admin.getByRole('dialog', { name: 'Publish this translation?' });
  await publish.click();
  await expect(dialog).toContainText(vietnameseTitle);
  await expect(dialog).toContainText(/\bvi\b/);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(dialog).toBeHidden();
  const summary = await callApi(admin, 'GET', api + '/' + publication + '?locale=vi');
  expect(recordOf(recordOf(summary.body)['data'])['status']).toBe('draft');

  await publish.click();
  const response = admin.waitForResponse(
    (reply) => reply.url().endsWith(api + '/' + publication + '/publish/vi') && reply.request().method() === 'POST',
  );
  await dialog.getByRole('button', { name: 'Publish', exact: true }).click();
  const published = await response;
  expect(published.status()).toBe(200);
  const destination = recordOf(recordOf(await published.json())['data'])['url'];
  if (typeof destination !== 'string') throw new Error('Expected the public address from the publish response.');
  expect(new URL(destination).origin).toBe('http://127.0.0.1:4411');
  await expect(admin.getByRole('link', { name: destination })).toBeVisible();
});
