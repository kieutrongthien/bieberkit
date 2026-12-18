/**
 * BieberKit
 *
 * @file        packages/mail/src/adapters/react-email/index.ts
 * @description The React Email adapter of the mail package: templates in several languages and the components that they draw with (M-02).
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

export { BlockHtml, MailButton, MailHeading, MailLayout, MailText, safeHref } from './layout.ts';
export type { MailLayoutProps } from './layout.ts';
export { createMailTemplates, defineMailTemplate } from './template.ts';
export type {
  MailFallback,
  MailTemplateDef,
  MailTemplates,
  MailTemplatesOptions,
  MailTexts,
  RenderedMail,
  Translate,
} from './template.ts';
