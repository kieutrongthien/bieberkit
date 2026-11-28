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

test.describe('UI-28 the roles screens', () => {
  const name = `ops ${randomUUID().slice(0, 8)}`;

  test('UI-28 ROL-01 to ROL-03 the list shows the roles, and one is added, changed and copied', async () => {
    const page = admin;
    await page.goto('/admin/');
    await menu(page).getByRole('menuitem', { name: 'Roles' }).click();
    await expect(page).toHaveURL(/\/admin\/roles$/);
    await expect(page.getByRole('link', { name: 'admin', exact: true })).toBeVisible();
    await checkScreen(page, 'roles-list');

    await page.getByRole('button', { name: 'Add a role' }).click();
    const drawer = page.getByRole('dialog');
    await drawer.getByLabel('Role name').fill(name);
    await drawer.getByRole('checkbox', { name: 'users.read', exact: true }).check();
    await checkScreen(page, 'roles-new');
    await drawer.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/roles\?role=/);

    await page.getByRole('checkbox', { name: 'roles.read', exact: true }).check();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('checkbox', { name: 'roles.read', exact: true })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'users.read', exact: true })).toBeChecked();
    await checkScreen(page, 'roles-role');

    await page.getByRole('button', { name: 'Duplicate' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Duplicate' }).click();
    await expect(page.getByRole('heading', { level: 2, name: `${name} copy` })).toBeVisible();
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

  test('UI-28 ROL-06 a built-in role says so, and only its rule of the second factor can be changed', async () => {
    const page = admin;
    await page.goto('/admin/roles');
    await page.getByRole('link', { name: 'admin', exact: true }).click();
    await expect(page.getByText('A built-in role.', { exact: false })).toBeVisible();
    await expect(page.getByLabel('Role name')).toBeDisabled();
    await expect(page.getByRole('checkbox', { name: 'users.read', exact: true })).toBeDisabled();
    await expect(page.getByRole('checkbox', { name: 'Its members must use a second factor' })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0);
  });
});

const siteName = (page: Page) => page.getByRole('textbox', { name: 'Site name' });

test.describe('UI-29 the settings screen', () => {
  test('UI-29 SET-03 a setting of a group is saved, kept, and reset to the default', async () => {
    const page = admin;
    await page.goto('/admin/');
    await menu(page).getByRole('menuitem', { name: 'Settings' }).click();
    await expect(page).toHaveURL(/\/admin\/settings$/);
    await expect(siteName(page)).toHaveValue('BieberKit');
    await checkScreen(page, 'settings-general');
    await siteName(page).fill('Screens site');
    await page.getByRole('button', { name: 'Save Site name' }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await page.reload();
    await expect(siteName(page)).toHaveValue('Screens site');
    await page.getByRole('button', { name: 'Reset Site name' }).click();
    await page.getByRole('tooltip').getByRole('button', { name: 'OK' }).click();
    await expect(siteName(page)).toHaveValue('BieberKit');
  });

  test('UI-29 POL-05 a value that would lock the person out is refused with its reason', async () => {
    const page = admin;
    await page.goto('/admin/settings');
    await page.getByRole('tab', { name: 'Security' }).click();
    await expect(page).toHaveURL(/tab=security/);
    const networks = page.getByRole('textbox', { name: 'Allowed networks for restricted roles' });
    await expect(page.getByRole('spinbutton', { name: 'Idle timeout (minutes)' })).toBeVisible();
    await checkScreen(page, 'settings-security');
    await networks.fill('203.0.113.0/24');
    await page.getByRole('button', { name: 'Save Allowed networks for restricted roles' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'lock you out' })).toBeVisible();
  });

  test('UI-29 OPS-03 the settings are exported, and a file is shown before it is imported', async () => {
    const page = admin;
    await page.goto('/admin/settings');
    const saved = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export' }).click();
    expect((await saved).suggestedFilename()).toBe('settings.json');
    await page.getByRole('button', { name: 'Import' }).click();
    await page.getByLabel('File').setInputFiles({
      name: 'settings.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ settings: [{ key: 'settings.site.name', value: 'Imported site' }] })),
    });
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('cell', { name: 'added' })).toBeVisible();
    await checkScreen(page, 'settings-import');
    await dialog.getByRole('button', { name: 'Apply' }).click();
    await expect(siteName(page)).toHaveValue('Imported site');
    await page.getByRole('button', { name: 'Reset Site name' }).click();
    await page.getByRole('tooltip').getByRole('button', { name: 'OK' }).click();
    await expect(siteName(page)).toHaveValue('BieberKit');
  });
});

const bell = (page: Page) => page.getByRole('button', { name: /^Inbox, / });

test.describe('UI-30 the notification screens', () => {
  const title = `Screens message ${randomUUID().slice(0, 8)}`;

  test('UI-30 NTF-06 a message is sent to a person, who sees the count in the header', async () => {
    const page = admin;
    await page.goto('/admin/');
    await menu(page).getByRole('menuitem', { name: 'Send a notification' }).click();
    await pick(page, 'To', 'admin@example.com', true);
    await page.keyboard.press('Escape');
    await page.getByLabel('Title').fill(title);
    await page.getByLabel('Message').fill('Sent by the browser test.');
    await page.getByLabel('Link').fill('https://example.com/news');
    await checkScreen(page, 'notifications-send');
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Sent.' })).toBeVisible();
    await expect(page.getByLabel('Title')).toHaveValue('');
    // The list for support is the generic list of the entity, for a person who may read all notifications.
    await menu(page).getByRole('menuitem', { name: 'Notification', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/notifications\/notifications$/);
    await expect(page.getByRole('cell', { name: title, exact: true })).toBeVisible();
  });

  test('UI-30 NTF-01 to NTF-03 the inbox shows it, it is marked as read and deleted', async () => {
    const page = admin;
    await page.goto('/admin/');
    await expect(bell(page)).not.toHaveAccessibleName('Inbox, 0 unread');
    await bell(page).click();
    await expect(page).toHaveURL(/\/admin\/inbox$/);
    await expect(page.getByText(title)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open the link' }).first()).toHaveAttribute(
      'href',
      'https://example.com/news',
    );
    await checkScreen(page, 'notifications-inbox');
    await page.getByRole('button', { name: `Mark as read: ${title}` }).click();
    await expect(page.getByRole('button', { name: `Mark as read: ${title}` })).toHaveCount(0);
    await page.getByRole('button', { name: 'Mark all as read' }).click();
    await expect(bell(page)).toHaveAccessibleName('Inbox, 0 unread');
    await page.getByRole('button', { name: `Delete: ${title}` }).click();
    await expect(page.getByText(title)).toHaveCount(0);
  });

  test('UI-30 NTF-04 a choice of what is received is kept', async () => {
    const page = admin;
    await page.goto('/admin/inbox');
    await page.getByRole('tab', { name: 'Preferences' }).click();
    const choice = page.getByRole('switch', { name: 'general, By email' });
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

interface Played {
  readonly folders: { id: string; name: string; parentId: string | null }[];
  readonly files: Record<string, unknown>[];
  readonly seen: string[];
}

/**
 * The media routes, played by the page: a project in `single` mode refuses the real ones, which want a tenant (see the note of
 * UI-31 in the roadmap), and the disk of this project cannot sign. The tests of the plugin hold the server.
 */
async function playLibrary(page: Page): Promise<Played> {
  const played: Played = { folders: [], files: [], seen: [] };
  await page.route('**/api/v1/media/**', async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    const path = url.pathname.replace('/api/v1/media/', '');
    const [kind, id, step] = path.split('/');
    const sent: Record<string, unknown> =
      route.request().postData() === null ? {} : JSON.parse(route.request().postData() ?? '{}');
    played.seen.push(`${method} ${path}`);
    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    const list = (data: unknown[]) => json({ data, meta: { pageSize: 20, nextCursor: null } });
    const none = () => route.fulfill({ status: 204 });
    if (kind === 'limits')
      return json({
        data: { maxBytes: 26214400, allowedTypes: ['image/png', 'text/plain'], quotaBytes: null, usedBytes: 0 },
      });
    if (kind === 'folders') {
      const at = played.folders.findIndex((folder) => folder.id === id);
      if (method === 'POST') {
        const parentId = typeof sent['parentId'] === 'string' ? sent['parentId'] : null;
        played.folders.push({ id: randomUUID(), name: String(sent['name']), parentId });
        return json({ data: played.folders.at(-1) }, 201);
      }
      if (method === 'DELETE') {
        played.folders.splice(at, 1);
        return none();
      }
      return list(played.folders.filter((folder) => folder.parentId === url.searchParams.get('parentId')));
    }
    const at = played.files.findIndex((file) => file['id'] === id);
    const found = played.files[at];
    if (step === 'upload-url')
      return json({ code: 'STORAGE_SIGNING_UNSUPPORTED', detail: 'The local disk cannot sign URLs.' }, 500);
    if (id === undefined && method === 'POST') {
      const made = {
        id: randomUUID(),
        ...sent,
        kind: 'document',
        status: 'pending',
        folderId: sent['folderId'] ?? null,
        createdAt: new Date().toISOString(),
      };
      played.files.push(made);
      return json({ data: made }, 201);
    }
    if (id === undefined) {
      const folderId = url.searchParams.get('folderId');
      return list(played.files.filter((file) => folderId === null || file['folderId'] === folderId));
    }
    if (method === 'DELETE') {
      played.files.splice(at, 1);
      return none();
    }
    if (method === 'PATCH') Object.assign(found ?? {}, sent);
    return json({ data: found });
  });
  return played;
}

const note = (type: string, filename: string) => ({ name: filename, mimeType: type, buffer: Buffer.from('hello') });

test.describe('UI-31 the media screen', () => {
  const folder = 'Screens folder';
  const name = 'notes.txt';

  test('UI-31 MED-03 to MED-07 limits, folders, upload, description, moving and deleting', async () => {
    const page = admin;
    const played = await playLibrary(page);
    await page.goto('/admin/');
    await menu(page).getByRole('menuitem', { name: 'Media' }).click();
    await expect(page.getByText('Up to 25.0 MB a file.', { exact: false })).toBeVisible();
    await page.getByRole('button', { name: 'New folder' }).click();
    await page.getByLabel('Folder name').fill(folder);
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
    await page.getByRole('button', { name: `Open the folder ${folder}` }).click();
    await expect(page).toHaveURL(/folder=/);
    await expect(page.getByText('No files here.')).toBeVisible();

    // A type that the project does not take is not sent.
    await page.getByLabel('Upload files').setInputFiles(note('application/x-msdownload', 'tool.exe'));
    await expect(page.getByRole('alert').filter({ hasText: 'This type of file is not allowed' })).toBeVisible();
    expect(played.seen.filter((call) => call === 'POST media')).toEqual([]);
    await page.getByLabel('Upload files').setInputFiles(note('text/plain', name));
    await expect(page.getByRole('alert').filter({ hasText: 'Use an S3 disk' })).toBeVisible();
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Waiting for upload' })).toBeVisible();
    await checkScreen(page, 'media-folder');
    await page.reload();
    await expect(page.getByRole('navigation', { name: 'Folder' }).getByRole('button', { name: folder })).toBeVisible();

    await page.getByRole('button', { name, exact: true }).click();
    const drawer = page.getByRole('dialog', { name });
    await drawer.getByLabel('Alternative text').fill('Notes of the test');
    await drawer.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await checkScreen(page, 'media-file');
    await drawer.getByRole('button', { name: 'Move' }).click();
    await page.getByRole('button', { name: 'Move here' }).click();
    await expect(page.getByText('The file was moved')).toBeVisible();
    await drawer.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByText('No files here.')).toBeVisible();

    await page.getByRole('button', { name: 'Delete folder' }).click();
    await page.getByRole('tooltip').getByRole('button', { name: 'OK' }).click();
    await expect(page.getByRole('button', { name: `Open the folder ${folder}` })).toHaveCount(0);
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('dialog', { name }).getByLabel('Alternative text')).toHaveValue('Notes of the test');
    await page.getByRole('dialog', { name }).getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('tooltip').getByRole('button', { name: 'OK' }).click();
    await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);
    expect(played.files).toEqual([]);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });
});

test.describe('UI-32 the audit log screen', () => {
  const reason = `Screens hold ${randomUUID().slice(0, 8)}`;

  test('UI-32 AUD-02 to AUD-04 entries are filtered, opened with their data, and exported', async () => {
    const page = admin;
    // An entry of its own: a setting that is saved and reset.
    await callApi(page, 'PUT', '/api/v1/settings/settings/settings.site.name', { value: 'Audited' });
    await callApi(page, 'DELETE', '/api/v1/settings/settings/settings.site.name', {});
    await page.goto('/admin/');
    await menu(page).getByRole('menuitem', { name: 'Audit log' }).click();
    await expect(page).toHaveURL(/\/admin\/audit-log$/);
    await page.getByLabel('Entity').fill('settings.Setting');
    await page.getByRole('button', { name: 'Filter', exact: true }).click();
    await expect(page.getByRole('cell', { name: /^settings\./ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Export CSV' })).toHaveAttribute('href', /entity=settings\.Setting/);
    await checkScreen(page, 'audit-log-entries');
    const saved = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Export CSV' }).click();
    expect((await saved).suggestedFilename()).toMatch(/\.csv$/);
    await page
      .getByRole('cell', { name: /^settings\./ })
      .first()
      .getByRole('button')
      .click();
    await expect(page.getByRole('dialog').getByText('Administrator')).toBeVisible();
    await expect(page.getByRole('dialog').getByText('Recorded data').first()).toBeVisible();
    await checkScreen(page, 'audit-log-entry');
  });

  test('UI-32 AUD-05 a hold is placed and released', async () => {
    const page = admin;
    await page.goto('/admin/audit-log');
    await page.getByRole('tab', { name: 'Holds' }).click();
    await page.getByRole('button', { name: 'Place a hold' }).click();
    const drawer = page.getByRole('dialog');
    await drawer.getByLabel('Entity').fill('users.User');
    await drawer.getByLabel('Reason').fill(reason);
    await drawer.getByRole('button', { name: 'Place a hold' }).click();
    await expect(page.getByRole('cell', { name: reason, exact: true })).toBeVisible();
    await checkScreen(page, 'audit-log-holds');
    await page.getByRole('button', { name: `Release: ${reason}` }).click();
    await page.getByRole('tooltip').getByRole('button', { name: 'OK' }).click();
    await expect(page.getByRole('cell', { name: reason, exact: true })).toHaveCount(0);
  });
});
