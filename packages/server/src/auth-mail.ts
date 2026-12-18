/**
 * BieberKit
 *
 * @file        packages/server/src/auth-mail.ts
 * @description Plain-text password reset, verification, invitation and MFA-reset callbacks using the queued mail contract (BPL-02, M-01, USR-10, USR-11).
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

import type { AuthMailOptions } from '@bieberkit/auth';
import { MAIL_JOB, prepareMessage } from '@bieberkit/mail';
import type { Mail, Mailbox, Message } from '@bieberkit/mail';
import { createMailTemplates } from '@bieberkit/mail/react-email';
import type { MailFallback } from '@bieberkit/mail/react-email';
import { currentEntityManager, emitEvent } from '@bieberkit/data/orm';
import {
  ACCOUNT_MAILS,
  inviteMail,
  mfaResetMail,
  newDeviceMail,
  resetPasswordMail,
  verifyEmailMail,
} from './mail-templates/account.ts';

export interface AuthMessagesOptions {
  /** The language of the mails: the default locale of the project. Without it, `en`. A person's own language is not read yet (ADR 0060). */
  readonly locale?: string;
  /** Hears a mail that fell back to `en` because it has no text in the language. */
  readonly onFallback?: (info: MailFallback) => void;
}

/** Human-facing messages for the authentication callbacks, from templates; delivery goes through the queue (M-02, M-01). */
export function authMessages(mail: Mail, from?: Mailbox, options: AuthMessagesOptions = {}): Required<AuthMailOptions> {
  const locale = options.locale ?? 'en';
  const templates = createMailTemplates({
    templates: ACCOUNT_MAILS,
    ...(options.onFallback === undefined ? {} : { onFallback: options.onFallback }),
  });
  const send = async (message: Message): Promise<void> => {
    const em = currentEntityManager();
    if (em?.isInTransaction() === true) {
      emitEvent(em, { name: MAIL_JOB, payload: prepareMessage(message, from) });
      return;
    }
    await mail.send(message);
  };
  const sendTemplate = async (to: string, template: { readonly name: string }, props: object): Promise<void> => {
    const { subject, html, text } = await templates.render(template.name, props, { locale });
    await send({ to, subject, html, text });
  };
  return {
    sendResetPassword: ({ to, url }) => sendTemplate(to, resetPasswordMail, { url }),
    sendVerification: ({ to, url }) => sendTemplate(to, verifyEmailMail, { url }),
    sendInvite: ({ to, url }) => sendTemplate(to, inviteMail, { url }),
    sendNewDevice: ({ to, device, ip, at }) => sendTemplate(to, newDeviceMail, { device, ip, at: at.toISOString() }),
    sendMfaReset: ({ to }) => sendTemplate(to, mfaResetMail, {}),
  };
}
