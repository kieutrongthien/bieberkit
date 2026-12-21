/**
 * BieberKit
 *
 * @file        packages/mail/src/adapters/react-email/template.ts
 * @description Mail templates: a component with its texts in several languages, rendered to a subject, HTML and a text part, with a fallback to en (M-02).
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

import { render } from '@react-email/render';
import type { ReactElement } from 'react';
import { mailError } from '../../contract.ts';

/** The texts of one language, by key. `{name}` in a text is replaced by the value of `name`. */
export type MailTexts = Readonly<Record<string, string>>;
export type Translate = (key: string, values?: Readonly<Record<string, string | number>>) => string;

export interface MailTemplateDef<Props> {
  /** Unique, such as `auth.reset-password`. */
  readonly name: string;
  /** The texts by language (`en`, `vi`, `zh`). `en` is required: it is what a missing language or a missing text falls back to. */
  readonly messages: Readonly<Record<string, MailTexts>>;
  readonly subject: (t: Translate, props: Props) => string;
  /** A pure function of its props: it reads no request, no database and no network. */
  readonly component: (context: {
    readonly t: Translate;
    readonly props: Props;
    readonly locale: string;
  }) => ReactElement;
}

export interface RenderedMail {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  /** The language that was used, which is `en` after a fallback. */
  readonly locale: string;
}

/** What a fallback tells: the language that was asked for, the one that was used, and the text that was missing, when it was one text. */
export interface MailFallback {
  readonly template: string;
  readonly requested: string;
  readonly used: string;
  readonly key: string | undefined;
}

export interface MailTemplatesOptions {
  readonly templates: readonly MailTemplateDef<never>[];
  /** Hears each fallback to `en`, so that a missing translation is reported and not silent. */
  readonly onFallback?: (info: MailFallback) => void;
}

export interface MailTemplates {
  // The caller gives the props that the template was defined with.
  // oxlint-disable-next-line typescript/no-unnecessary-type-parameters
  render<Props>(name: string, props: Props, options: { readonly locale: string }): Promise<RenderedMail>;
}

const FALLBACK = 'en';

/** The text part keeps the case of the words: the default of the converter writes a heading in capitals. */
const TEXT_OPTIONS = {
  selectors: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((selector) => ({ selector, options: { uppercase: false } })),
};

/** Checks a template when it is defined: a name and an `en` text, so that nothing is left with no words. */
// `Props` is the type that the component and the subject share; it is the only place that it is named.
// oxlint-disable-next-line typescript/no-unnecessary-type-parameters
export function defineMailTemplate<Props>(def: MailTemplateDef<Props>): MailTemplateDef<Props> {
  if (def.name.trim() === '') {
    throw mailError('MAIL_TEMPLATE_INVALID', 500, 'A mail template needs a name.', 'Name it like auth.reset-password.');
  }
  if (def.messages[FALLBACK] === undefined) {
    throw mailError(
      'MAIL_TEMPLATE_INVALID',
      500,
      `The template ${def.name} has no texts in en.`,
      'Write the en texts: they are what a missing language falls back to.',
    );
  }
  return def;
}

/** The language of a tag among the ones that a template has: `vi-VN` is `vi`, and the case does not matter. */
function pick(messages: Readonly<Record<string, MailTexts>>, requested: string): string | undefined {
  const tag = requested.trim().toLowerCase().replaceAll('_', '-');
  const known = Object.keys(messages);
  const exact = known.find((locale) => locale.toLowerCase() === tag);
  if (exact !== undefined) return exact;
  const language = tag.split('-')[0] ?? '';
  return known.find((locale) => locale.toLowerCase() === language);
}

const fill = (text: string, values: Readonly<Record<string, string | number>> | undefined): string =>
  values === undefined ? text : text.replace(/\{(\w+)\}/g, (whole, name: string) => String(values[name] ?? whole));

/** React writes comments (`<!--$-->`, `<!--html-->`) where it hoists the root elements; a mail has no use for them. */
const withoutMarkers = (html: string): string => html.replace(/<!--\$?\/?(?:\$|html|head|body)?-->/g, '');

/** A subject is one line (M-03): a line break that a prop brought becomes a space. */
const oneLine = (subject: string): string => subject.replace(/[\r\n\u2028\u2029]+/g, ' ').trim();

export function createMailTemplates(options: MailTemplatesOptions): MailTemplates {
  const byName = new Map<string, MailTemplateDef<never>>();
  for (const template of options.templates) {
    if (byName.has(template.name)) {
      throw mailError(
        'MAIL_TEMPLATE_INVALID',
        500,
        `Two mail templates are named ${template.name}.`,
        'Give each template its own name.',
      );
    }
    byName.set(template.name, defineMailTemplate(template));
  }
  return {
    // The caller gives the props that the template was defined with.
    // oxlint-disable-next-line typescript/no-unnecessary-type-parameters
    async render<Props>(name: string, props: Props, ask: { readonly locale: string }): Promise<RenderedMail> {
      // `createMailTemplates` keeps its templates as `MailTemplateDef<never>`, and the caller gives the props that this one was defined with.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      const template = byName.get(name) as MailTemplateDef<Props> | undefined;
      if (template === undefined) {
        throw mailError(
          'MAIL_TEMPLATE_UNKNOWN',
          500,
          `There is no mail template named ${name}.`,
          'Pass it to createMailTemplates({ templates }).',
        );
      }
      const chosen = pick(template.messages, ask.locale);
      const used = chosen ?? FALLBACK;
      if (chosen === undefined) {
        options.onFallback?.({ template: name, requested: ask.locale, used: FALLBACK, key: undefined });
      }
      const english = template.messages[FALLBACK] ?? {};
      const own = template.messages[used] ?? english;
      const t: Translate = (key, values) => {
        let text = own[key];
        if (text === undefined && used !== FALLBACK) {
          text = english[key];
          if (text !== undefined) options.onFallback?.({ template: name, requested: ask.locale, used: FALLBACK, key });
        }
        if (text === undefined) {
          throw mailError(
            'MAIL_TEMPLATE_INVALID',
            500,
            `The template ${name} has no text ${key} in en.`,
            'Add the text to the en messages.',
          );
        }
        return fill(text, values);
      };
      const element = template.component({ t, props, locale: used });
      const [html, text] = await Promise.all([
        render(element),
        render(element, { plainText: true, htmlToTextOptions: TEXT_OPTIONS }),
      ]);
      return { subject: oneLine(template.subject(t, props)), html: withoutMarkers(html), text, locale: used };
    },
  };
}
