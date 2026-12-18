/**
 * BieberKit
 *
 * @file        packages/server/src/auth-mail.test.ts
 * @description Tests of password reset and verification messages sent through the real mailer and memory transport (BPL-02, M-03).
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

import { expect, it, onTestFinished } from 'vitest';
import { createLogger } from '@bieberkit/core';
import { createMailer, createMemoryTransport } from '@bieberkit/mail';
import { createContent } from '@bieberkit/content';
import { BlockHtml, createMailTemplates, defineMailTemplate, MailLayout } from '@bieberkit/mail/react-email';
import { createElement as h } from 'react';
import { authMessages } from './auth-mail.ts';
import { createQueue } from '@bieberkit/queue';
import {
  applyPluginMigrations,
  createDatabase,
  DATA_PLUGIN,
  dataMigrationSteps,
  runInTransaction,
} from '@bieberkit/data/orm';

async function setup(options: Parameters<typeof authMessages>[2] = {}) {
  const transport = createMemoryTransport();
  const from = { name: 'BieberKit', address: 'hello@example.test' };
  const mailer = createMailer({
    from,
    transport,
    logger: createLogger({ level: 'fatal', role: 'web', write: () => {} }),
  });
  const queue = await createQueue({ driver: 'sync', jobs: [mailer.job] });
  onTestFinished(async () => {
    await queue.close();
    await mailer.close();
  });
  return { messages: authMessages(mailer.over(queue), from, options), transport };
}

it('BPL-02 the reset message names the link and has no line break in its subject', async () => {
  const { messages, transport } = await setup();
  const url = 'https://app.test/reset-password?token=reset-42';
  await messages.sendResetPassword({ to: 'reader@example.test', url, token: 'reset-42' });
  expect(transport.sent).toHaveLength(1);
  expect(transport.sent[0]).toMatchObject({
    to: [{ address: 'reader@example.test' }],
    subject: expect.stringMatching(/password|reset/i),
    text: expect.stringContaining(url),
  });
  expect(transport.sent[0]?.subject).not.toMatch(/[\r\n]/);
});

it('BPL-02 the verification message names the verification link', async () => {
  const { messages, transport } = await setup();
  const url = 'https://app.test/verify-email?token=verify-42';
  await messages.sendVerification({ to: 'reader@example.test', url, token: 'verify-42' });
  expect(transport.sent).toHaveLength(1);
  expect(transport.sent[0]).toMatchObject({
    to: [{ address: 'reader@example.test' }],
    subject: expect.stringMatching(/verify|verification/i),
    text: expect.stringContaining(url),
  });
  expect(transport.sent[0]?.subject).not.toMatch(/[\r\n]/);
});
it('BPL-02 authentication mail stays in the transaction and rollback sends nothing', async () => {
  const { messages, transport } = await setup();
  const db = await createDatabase(
    { DB_CONNECTION: 'sqlite', DATABASE_URL: ':memory:', DATABASE_READ_URLS: [], DB_POOL_MAX: 1 },
    { entities: [] },
  );
  onTestFinished(() => db.close());
  await applyPluginMigrations(db, dataMigrationSteps, { pluginOrder: [DATA_PLUGIN] });
  await expect(
    runInTransaction(db, async (em) => {
      await messages.sendResetPassword({
        to: 'reader@example.test',
        url: 'https://app.test/reset?token=42',
        token: '42',
      });
      expect(transport.sent).toEqual([]);
      await em.flush();
      throw new Error('cancelled');
    }),
  ).rejects.toThrow('cancelled');
  expect(transport.sent).toEqual([]);
  expect(await db.orm.em.getConnection().execute('select * from bk_outbox')).toEqual([]);
});

const URL_OF = 'https://app.test/link?token=t-42';
const SENDERS = [
  ['sendResetPassword', { to: 'reader@example.test', url: URL_OF, token: 't-42' }],
  ['sendVerification', { to: 'reader@example.test', url: URL_OF, token: 't-42' }],
  ['sendInvite', { to: 'reader@example.test', url: URL_OF, token: 't-42' }],
  [
    'sendNewDevice',
    { to: 'reader@example.test', device: 'Firefox on Linux', ip: '203.0.113.9', at: new Date('2026-12-18T01:02:03Z') },
  ],
  ['sendMfaReset', { to: 'reader@example.test' }],
] as const;

it('M-02 each of the five account mails is sent in en, vi and zh, each with html and a text part, and the mails differ by language', async () => {
  const seen = new Map<string, string[]>();
  for (const locale of ['en', 'vi', 'zh']) {
    const { messages, transport } = await setup({ locale });
    for (const [name, input] of SENDERS) {
      // @ts-expect-error each sender takes its own input, which the table above pairs with it.
      await messages[name](input);
    }
    expect(transport.sent).toHaveLength(5);
    for (const sent of transport.sent) {
      expect(sent.html).toContain(`lang="${locale}"`);
      expect(sent.subject).not.toMatch(/[\r\n]/);
      expect(sent.text).toBeTruthy();
    }
    // The three that carry a link name it in both parts.
    for (const sent of transport.sent.slice(0, 3)) {
      expect(sent.html).toContain(URL_OF);
      expect(sent.text).toContain(URL_OF);
    }
    const device = transport.sent[3];
    expect(device?.text).toContain('Firefox on Linux');
    expect(device?.text).toContain('203.0.113.9');
    expect(device?.text).toContain('2026-12-18T01:02:03.000Z');
    seen.set(
      locale,
      transport.sent.map((sent) => sent.subject),
    );
  }
  const [en, vi, zh] = [seen.get('en') ?? [], seen.get('vi') ?? [], seen.get('zh') ?? []];
  expect(en[0]).toBe('Reset your password');
  for (let n = 0; n < 5; n += 1) expect(new Set([en[n], vi[n], zh[n]]).size).toBe(3);
});

it('M-02 a locale that the account mails lack is sent in en and reported, and the default is en', async () => {
  const heard: unknown[] = [];
  const { messages, transport } = await setup({ locale: 'fr', onFallback: (info) => void heard.push(info) });
  await messages.sendMfaReset({ to: 'reader@example.test' });
  expect(transport.sent[0]?.subject).toBe('Your second factor was removed');
  expect(heard).toEqual([{ template: 'auth.mfa-reset', requested: 'fr', used: 'en', key: undefined }]);
  const plain = await setup();
  await plain.messages.sendMfaReset({ to: 'reader@example.test' });
  expect(plain.transport.sent[0]?.html).toContain('lang="en"');
});

it('CNT-05 block content in a mail goes through the serializer, and a script block or a javascript: link does not get through', async () => {
  const document = {
    version: 1,
    blocks: [
      { type: 'paragraph', content: [{ text: 'Hello' }] },
      { type: 'paragraph', content: [{ text: 'link', href: 'javascript:alert(1)' }] },
      { type: 'script', src: 'https://evil.test/x.js' },
      { type: 'paragraph', content: [{ text: '<img src=x onerror=alert(1)>' }] },
    ],
  };
  const news = defineMailTemplate<{ readonly html: string }>({
    name: 'test.news',
    messages: { en: { subject: 'News' } },
    subject: (t) => t('subject'),
    component: ({ props, locale }) =>
      h(MailLayout, { lang: locale, title: 'News' }, h(BlockHtml, { html: props.html })),
  });
  const rendered = await createMailTemplates({ templates: [news] }).render(
    'test.news',
    { html: createContent().html(document) },
    { locale: 'en' },
  );
  expect(rendered.html).toContain('Hello');
  expect(rendered.html).not.toMatch(/<script|javascript:|evil\.test|<img /i);
  expect(rendered.html).not.toMatch(/<!--/);
});
