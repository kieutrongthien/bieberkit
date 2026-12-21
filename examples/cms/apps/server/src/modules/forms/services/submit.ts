/**
 * cms
 *
 * @file        apps/server/src/modules/forms/services/submit.ts
 * @description Limits submissions, checks the honeypot and stores the accepted form.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createHash } from 'node:crypto';
import { limitActor } from '@bieberkit/auth';
import { runInTransaction } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { HttpError } from '@bieberkit/http';
import { FORM_KINDS, Submission } from '../entities/submission.ts';

const text = (value: unknown): string => typeof value === 'string' ? value : '';

export async function submitForm(db: Database, kind: unknown, ip: string | undefined, body: unknown): Promise<void> {
  const form = FORM_KINDS.find((candidate) => candidate === kind);
  if (form === undefined) throw new HttpError('FORM_UNKNOWN', 404, 'No such public form.', 'Choose one of the site forms.');
  if (ip === undefined) throw new HttpError('FORM_ADDRESS_REQUIRED', 500, 'The request has no visitor address.', 'Check the HTTP pipeline.');
  await limitActor(db, {
    action: 'site-form-' + form,
    actorId: createHash('sha256').update(ip).digest('hex'),
    rule: { max: 5, window: 600 },
  });
  const fields = typeof body === 'object' && body !== null ? Object.fromEntries(Object.entries(body)) : {};
  const website = text(fields['website']);
  if (website.trim() !== '') return;
  const email = text(fields['email']).trim();
  const name = text(fields['name']).trim();
  const message = text(fields['message']).trim();
  if (email === '' || (form !== 'newsletter' && name === '') || (form === 'contact' && message === '')) {
    throw new HttpError('FORM_FIELDS_REQUIRED', 400, 'Fill in the required fields.', 'Enter the requested information and submit again.');
  }
  await runInTransaction(db, async (em) => {
    em.create(em.getMetadata().getByClassName(Submission.name).class, {
      kind: form,
      email,
      name: form === 'newsletter' ? null : name,
      message: form === 'contact' ? message : null,
    });
    await em.flush();
  });
}
