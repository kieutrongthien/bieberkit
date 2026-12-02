/**
 * BieberKit
 *
 * @file        packages/create/src/scaffold/site-forms.ts
 * @description Generates the project module for public form submissions.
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

import type { AdminApp } from './admin.ts';
import type { ProjectFile } from './render.ts';

// These imports belong to the generated server rather than the scaffolder.
const DATA = '@bieberkit/data';
const ORM = '@bieberkit/data/orm';
const AUTH = '@bieberkit/auth';
const HTTP = '@bieberkit/http';

export function siteFormFiles(header: AdminApp['header']): ProjectFile[] {
  const file = (name: string, description: string, source: string): ProjectFile => {
    const path = `apps/server/src/modules/forms/${name}`;
    return { path, content: header('block', path, description) + source };
  };
  return [
    file(
      'module.ts',
      'Declares the public forms and their stored submissions.',
      `import { defineModule } from '@bieberkit/core';
import type { ModuleDef } from '@bieberkit/core';
import { Submission } from './entities/submission.ts';
import { routes } from './routes/index.ts';

const forms: ModuleDef = defineModule({ name: 'forms', entities: [Submission], routes });
export default forms;
`,
    ),
    file(
      'entities/submission.ts',
      'Defines the data stored by a public form.',
      `import { defineEntity, f } from '${DATA}';
import type { EntityDef } from '${DATA}';

export const FORM_KINDS = ['contact', 'newsletter', 'lead'] as const;

export const Submission: EntityDef<'forms.Submission'> = defineEntity({
  name: 'forms.Submission',
  table: 'site_form_submissions',
  fields: {
    id: f.id(),
    kind: f.oneOf(FORM_KINDS).index(),
    email: f.email().pii(),
    name: f.string({ max: 120 }).optional().pii(),
    message: f.text({ max: 4000 }).optional().pii(),
    createdAt: f.createdAt(),
  },
  permissions: { read: 'forms.submission.read' },
  label: { en: 'Form submission', vi: 'Nội dung gửi qua biểu mẫu', zh: '表单提交' },
  api: { list: true, get: true },
  admin: { title: 'email', list: ['kind', 'email', 'createdAt'] },
});
`,
    ),
    file(
      'services/submit.ts',
      'Limits submissions, checks the honeypot and stores the accepted form.',
      `import { createHash } from 'node:crypto';
import { limitActor } from '${AUTH}';
import { runInTransaction } from '${ORM}';
import type { Database } from '${ORM}';
import { HttpError } from '${HTTP}';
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
`,
    ),
    file(
      'routes/index.ts',
      'Registers the endpoint that accepts submissions from the site.',
      `import { defineRoute } from '${HTTP}';
import type { RouteDef } from '${HTTP}';
import { FORM_KINDS } from '../entities/submission.ts';
import { submitForm } from '../services/submit.ts';

export const routes: readonly RouteDef[] = [defineRoute({
  method: 'POST',
  url: '/api/v1/site/forms/:kind',
  public: true,
  schema: {
    params: { type: 'object', properties: { kind: { type: 'string', enum: FORM_KINDS } }, required: ['kind'] },
    body: {
      type: 'object',
      additionalProperties: false,
      properties: {
        email: { type: 'string', format: 'email', maxLength: 254 },
        name: { type: 'string', maxLength: 120 },
        message: { type: 'string', maxLength: 4000 },
        website: { type: 'string', maxLength: 2048 },
      },
    },
    response: { 202: {
      type: 'object', properties: { accepted: { type: 'boolean' } }, required: ['accepted'],
    } },
  },
  handler: async (ctx) => {
    await submitForm(ctx.services.database, ctx.params['kind'], ctx.ip, ctx.body);
    ctx.status(202);
    ctx.header('cache-control', 'no-store');
    return { accepted: true };
  },
})];
`,
    ),
  ];
}
