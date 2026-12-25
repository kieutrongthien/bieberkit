/**
 * BieberKit
 *
 * @file        e2e/support.ts
 * @description What the browser tests share: the administrator, the sign in, and rows made through the API so that a test starts from the list that it needs.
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

import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { expect } from '@playwright/test';
import type { Download, Page } from '@playwright/test';

export const EMAIL = 'admin@example.com';
export const PASSWORD = 'Playwright-Admin-Passw0rd!';

/** Signs in through the login screen and waits for the welcome page. `path` is where the admin is: `/admin/` or `/`. */
export async function signIn(page: Page, path = '/admin/'): Promise<void> {
  await page.goto(path);
  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();
}

let addresses = 0;

/**
 * Gives the page an address that no test had before. Every request but one for a hashed file of the admin counts for its address
 * (SEC-10), and a file of tests that opens a screen each second can pass the 1200 a minute: the next one then finds a page of 429.
 */
export async function ownAddress(page: Page): Promise<void> {
  addresses += 1;
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': `10.77.${String(addresses >> 8)}.${String(addresses & 255)}` });
}

/** A call to the API from the page itself, so that the browser sends what it sends for the admin: the cookie and the fetch metadata. */
export async function callApi(
  page: Page,
  method: string,
  path: string,
  body?: Record<string, unknown>,
  headers: Record<string, string> = {},
): Promise<{ status: number; body: unknown }> {
  expect(page.url(), 'the page is on the admin before it calls the API').toMatch(/^https?:/);
  return page.evaluate(
    async (call) => {
      const response = await fetch(call.path, {
        method: call.method,
        credentials: 'same-origin',
        headers: {
          accept: 'application/json',
          ...(call.body === undefined ? {} : { 'content-type': 'application/json' }),
          ...call.headers,
        },
        ...(call.body === undefined ? {} : { body: JSON.stringify(call.body) }),
      });
      const text = await response.text();
      return { status: response.status, body: text === '' ? null : (JSON.parse(text) as unknown) };
    },
    { method, path, body, headers },
  );
}

export async function makeRow(
  page: Page,
  path: string,
  body: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const answer = await callApi(page, 'POST', path, body);
  expect(answer.status, JSON.stringify(answer.body)).toBe(201);
  const data =
    typeof answer.body === 'object' && answer.body !== null && 'data' in answer.body ? answer.body.data : undefined;
  if (typeof data !== 'object' || data === null) throw new Error('The API did not answer a row.');
  return Object.fromEntries(Object.entries(data));
}

export const ACCOUNTS = '/api/v1/crm/accounts';

/** A value of a JSON text that is read as a record, or an empty one: a test reads what a body holds and checks it, and does not cast it. */
export function recordOf(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {};
}

/**
 * The newest password link that was mailed to an address. The browser test runs no worker, so the mail waits in the outbox of the
 * database that `serve.mjs` made.
 */
export function mailedLink(email: string, port = 4310): string {
  const database = new DatabaseSync(join(tmpdir(), `bk-e2e-${String(port)}.db`), { readOnly: true });
  try {
    // The copies that the server of the tests keeps: the worker removes a record of the outbox once it is sent.
    const rows = database.prepare('select * from e2e_outbox').all();
    const found = rows
      .map((row) => JSON.stringify(row))
      .filter((text) => text.includes(email))
      .flatMap((text) => text.match(/https?:\/\/[^\s"\\]+\/api\/auth\/reset-password\/[^\s"\\]+/g) ?? []);
    const link = found.at(-1);
    if (link === undefined) throw new Error(`No password link was mailed to ${email}.`);
    return link;
  } finally {
    database.close();
  }
}

/**
 * Waits for the animations that end. Ant Design fades its colors when the palette or a panel changes, whatever the person asked about
 * motion, and axe would read a color half way. An animation that never ends, such as a spinner, is not waited for, and neither
 * is one inside a part that is closed: the browser does not draw it, and never says that it finished.
 */
export const settle = (page: Page): Promise<unknown> =>
  page.evaluate(async () => {
    // Two frames: a change of the palette starts its transitions on the frame after it.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
        .filter((animation) => {
          const { effect } = animation;
          const target = effect instanceof KeyframeEffect ? effect.target : null;
          return target?.closest('details:not([open]) > :not(summary)') == null;
        })
        .map((animation) => animation.finished.catch(() => undefined)),
    );
  });

/**
 * Has the admin follow the system, as a person can choose in the menu of the account, so that a test that emulates a color scheme
 * draws that palette (UI-06). The default is light, so without this a case for the dark palette would check the light one.
 */
export async function followSystem(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (window.localStorage.getItem('bk-admin-appearance') === null)
      window.localStorage.setItem('bk-admin-appearance', 'system');
  });
}

/** The palette that is drawn now: a case for one must not pass on the other. */
export async function expectPalette(page: Page, mode: 'light' | 'dark'): Promise<void> {
  await expect(page.locator('html')).toHaveAttribute('data-theme', mode);
}

/**
 * Asks the open table for its file: the format is chosen in the box that the button opens, and the file is saved when the worker has
 * made it (IO-01, UI-40).
 */
export async function exportFile(page: Page, format: 'CSV' | 'Excel', rows?: RegExp): Promise<Download> {
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const box = page.getByRole('dialog', { name: 'Export' });
  if (rows !== undefined) await box.getByRole('radio', { name: rows }).check();
  await box.getByRole('radio', { name: new RegExp(`^${format} `) }).check();
  const saving = page.waitForEvent('download');
  await box.getByRole('button', { name: 'Make the file' }).click();
  return saving;
}
