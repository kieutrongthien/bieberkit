/**
 * BieberKit
 *
 * @file        packages/mail/src/adapters/react-email/template.test.ts
 * @description Tests of the mail templates: the three languages, the fallback to en, the subject, escaping, block HTML and the checks of M-03 that still hold (M-02).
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

import { createElement as h } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { prepareMessage } from '../../contract.ts';
import { BlockHtml, MailButton, MailHeading, MailLayout, MailText } from './layout.ts';
import { createMailTemplates, defineMailTemplate } from './template.ts';

interface Props {
  readonly name: string;
  readonly url: string;
}

const greeting = defineMailTemplate<Props>({
  name: 'test.greeting',
  messages: {
    en: { subject: 'Welcome, {name}', hello: 'Hello {name}', open: 'Open the page', only: 'Only in English' },
    vi: { subject: 'Chào mừng, {name}', hello: 'Xin chào {name}', open: 'Mở trang' },
    zh: { subject: '欢迎，{name}', hello: '你好 {name}', open: '打开页面' },
  },
  subject: (t, props) => t('subject', { name: props.name }),
  component: ({ t, props, locale }) =>
    h(
      MailLayout,
      { lang: locale, title: t('subject', { name: props.name }) },
      h(MailHeading, null, t('hello', { name: props.name })),
      h(MailText, null, t('only')),
      h(MailButton, { href: props.url }, t('open')),
    ),
});

const templates = (onFallback?: (info: unknown) => void) =>
  createMailTemplates({ templates: [greeting], ...(onFallback === undefined ? {} : { onFallback }) });

const props: Props = { name: 'Lan', url: 'https://app.test/open?token=t-1' };

describe('M-02 a template in three languages', () => {
  it('M-02 renders in en, vi and zh with the subject, the html and the text part of each', async () => {
    const out = templates();
    const en = await out.render('test.greeting', props, { locale: 'en' });
    const vietnamese = await out.render('test.greeting', props, { locale: 'vi' });
    const zh = await out.render('test.greeting', props, { locale: 'zh' });
    expect([en.subject, vietnamese.subject, zh.subject]).toEqual(['Welcome, Lan', 'Chào mừng, Lan', '欢迎，Lan']);
    expect(en.html).toMatch(/^<!DOCTYPE/);
    expect(en.html).toContain('lang="en"');
    expect(vietnamese.html).toContain('Xin chào Lan');
    expect(zh.html).toContain('你好 Lan');
    expect(zh.html).toContain('href="https://app.test/open?token=t-1"');
    // The text part has the words and the link, and no tag.
    expect(vietnamese.text).toContain('Xin chào Lan');
    expect(vietnamese.text).toContain('https://app.test/open?token=t-1');
    expect(vietnamese.text).not.toMatch(/<[a-z]/i);
    expect([en.locale, vietnamese.locale, zh.locale]).toEqual(['en', 'vi', 'zh']);
  });

  it('M-02 the html has no marker of React in it', async () => {
    const out = await templates().render('test.greeting', props, { locale: 'en' });
    expect(out.html).not.toMatch(/<!--/);
  });

  it('M-02 a locale with a region uses its language, and the case does not matter', async () => {
    const out = templates();
    expect((await out.render('test.greeting', props, { locale: 'vi-VN' })).locale).toBe('vi');
    expect((await out.render('test.greeting', props, { locale: 'ZH-cn' })).locale).toBe('zh');
  });

  it('M-02 a locale that the template lacks falls back to en and is reported', async () => {
    const heard = vi.fn<(info: unknown) => void>();
    const out = templates(heard);
    const rendered = await out.render('test.greeting', props, { locale: 'fr' });
    expect(rendered.locale).toBe('en');
    expect(rendered.subject).toBe('Welcome, Lan');
    expect(heard).toHaveBeenCalledWith({ template: 'test.greeting', requested: 'fr', used: 'en', key: undefined });
  });

  it('M-02 a text that one language lacks is the English one, and is reported with its key', async () => {
    const heard = vi.fn<(info: unknown) => void>();
    const rendered = await templates(heard).render('test.greeting', props, { locale: 'vi' });
    expect(rendered.html).toContain('Only in English');
    expect(heard).toHaveBeenCalledWith({ template: 'test.greeting', requested: 'vi', used: 'en', key: 'only' });
  });

  it('M-02 a template with no en is refused when it is defined, and so is a name that is taken', () => {
    expect(() =>
      defineMailTemplate({ name: 'x.y', messages: { vi: { a: 'b' } }, subject: () => 's', component: () => h('p') }),
    ).toThrow(/en/);
    expect(() => createMailTemplates({ templates: [greeting, greeting] })).toThrow(/test\.greeting/);
  });

  it('M-02 asking for a template that does not exist is an error with a code', async () => {
    await expect(templates().render('nope', props, { locale: 'en' })).rejects.toMatchObject({
      code: 'MAIL_TEMPLATE_UNKNOWN',
    });
  });
});

describe('M-02 what a template writes', () => {
  it('M-02 the props are escaped in the html', async () => {
    const out = await templates().render(
      'test.greeting',
      { name: '<script>alert(1)</script>', url: 'https://a.test/' },
      { locale: 'en' },
    );
    expect(out.html).not.toContain('<script>');
    expect(out.html).toContain('&lt;script&gt;');
  });

  it('M-02 the subject has no line break even when a prop has one, and M-03 still refuses one in a message', async () => {
    const out = await templates().render(
      'test.greeting',
      { name: 'Lan\r\nBcc: x@evil.test', url: 'https://a.test/' },
      { locale: 'en' },
    );
    expect(out.subject).not.toMatch(/[\r\n]/);
    expect(() =>
      prepareMessage({ to: 'a@b.test', subject: 'one\ntwo', text: 'x' }, { address: 'from@b.test' }),
    ).toThrow(/line break|newline|subject/i);
  });

  it('M-02 a button with an address that is not http, https or mailto has no link', async () => {
    const out = await templates().render(
      'test.greeting',
      { name: 'Lan', url: 'javascript:alert(1)' },
      { locale: 'en' },
    );
    expect(out.html).not.toContain('javascript:');
  });

  it('CNT-05 block html goes in through BlockHtml and only there', async () => {
    const withBlocks = defineMailTemplate<{ readonly html: string; readonly note: string }>({
      name: 'test.blocks',
      messages: { en: { subject: 'News' } },
      subject: (t) => t('subject'),
      component: ({ props: given, locale }) =>
        h(
          MailLayout,
          { lang: locale, title: 'News' },
          h(MailText, null, given.note),
          h(BlockHtml, { html: given.html }),
        ),
    });
    const out = await createMailTemplates({ templates: [withBlocks] }).render(
      'test.blocks',
      { html: '<h2>Title</h2><p>Body <b>bold</b></p>', note: '<b>not html</b>' },
      { locale: 'en' },
    );
    expect(out.html).toContain('<h2>Title</h2><p>Body <b>bold</b></p>');
    expect(out.html).toContain('&lt;b&gt;not html&lt;/b&gt;');
    expect(out.text).toContain('Title');
  });
});
