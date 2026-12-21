/**
 * cms
 *
 * @file        apps/server/src/modules/forms/entities/submission.ts
 * @description Defines the data stored by a public form.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';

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
