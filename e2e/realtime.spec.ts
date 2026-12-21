/**
 * BieberKit
 *
 * @file        e2e/realtime.spec.ts
 * @description Browser test of realtime in the admin: a list changes with no reload when a signal comes, and an admin of a server with no Valkey polls and shows no error (RT-02, RT-03).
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
import { ACCOUNTS, callApi, makeRow, signIn } from './support.ts';

const EVENTS = '**/api/v1/events';

test.describe.configure({ mode: 'serial' });

test('RT-03 a list changes with no reload when a signal comes and another session wrote', async ({ page }) => {
  // The server of this test has no Valkey and no worker, so the stream is played by the test: the same frames that the hub writes
  // (ADR 0059), sent when the test says. What it proves is the admin: the metadata, the stream, the key of the list and the refetch.
  await page.route('**/api/v1/_meta', async (route) => {
    const answer = await route.fetch();
    const body = recordOfJson(await answer.text());
    await route.fulfill({ response: answer, json: { ...body, realtime: true } });
  });
  const held = Promise.withResolvers<void>();
  let opened = 0;
  await page.route(EVENTS, async (route) => {
    opened += 1;
    if (opened > 1) {
      // The browser reconnects when this answer ends. Nothing more is sent: the stream is only held back.
      await route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream' }, body: ': ping\n\n' });
      return;
    }
    await held.promise;
    const frame = { event: 'crm.account.created', entity: 'crm.Account', id: '00000000-0000-4000-8000-000000000001' };
    await route.fulfill({
      status: 200,
      headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' },
      body: `event: ready\ndata: {}\n\nevent: signal\ndata: ${JSON.stringify(frame)}\n\n`,
    });
  });

  await signIn(page);
  // A click, not an address: a new page would close the stream that the test holds back.
  await page.getByRole('menuitem', { name: 'Account' }).click();
  await expect(page).toHaveURL(/\/admin\/crm\/accounts$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Account' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'RT-NEW' })).toHaveCount(0);

  // Another session writes. This page does not reload and is not told by any poll of the list.
  const navigations: string[] = [];
  page.on('framenavigated', (frame) => void navigations.push(frame.url()));
  const written = await callApi(page, 'POST', ACCOUNTS, { code: 'RT-NEW', name: 'Written elsewhere' });
  expect(written.status).toBe(201);
  await expect(page.getByRole('link', { name: 'RT-NEW' })).toHaveCount(0);

  held.resolve();
  await expect(page.getByRole('link', { name: 'RT-NEW' })).toBeVisible();
  expect(navigations).toEqual([]);
});

test('RT-02 the admin of a server that says realtime is off asks for no stream, polls and shows no error', async ({
  page,
}) => {
  // The metadata is what a server without Valkey answers (REDIS_URL unset, which the boot test of the server covers). The project of
  // this test has a REDIS_URL in its .env, so the answer is made here.
  await page.route('**/api/v1/_meta', async (route) => {
    const answer = await route.fetch();
    await route.fulfill({ response: answer, json: { ...recordOfJson(await answer.text()), realtime: false } });
  });
  const asked: string[] = [];
  page.on('request', (request) => void asked.push(new URL(request.url()).pathname));
  await signIn(page);
  await makeRow(page, ACCOUNTS, { code: 'RT-POLL', name: 'Polled' });
  await page.getByRole('menuitem', { name: 'Account' }).click();
  await expect(page.getByRole('link', { name: 'RT-POLL' })).toBeVisible();
  expect(asked).not.toContain('/api/v1/events');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

function recordOfJson(text: string): Record<string, unknown> {
  const value: unknown = JSON.parse(text);
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {};
}
