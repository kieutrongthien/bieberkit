/**
 * BieberKit
 *
 * @file        packages/documents/src/define.test.ts
 * @description Tests of the declaration of a document: its name, its entity, its permission, its label and its template (MOD-14, DOC-01).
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

import { describe, expect, it } from 'vitest';
import type { DocumentDef } from './define.ts';
import { defineDocument } from './define.ts';

const base = (extra: Partial<DocumentDef> = {}): DocumentDef => ({
  name: 'sales.invoice',
  entity: 'sales.Invoice',
  permission: 'sales.invoice.print',
  template: new URL('file:///srv/app/documents/invoice.ts'),
  label: { en: 'Invoice', vi: 'Hóa đơn' },
  ...extra,
});

const refusal = (def: DocumentDef): { code: string; message: string } => {
  try {
    defineDocument(def);
  } catch (error) {
    return { code: String(Reflect.get(Object(error), 'code')), message: String(Reflect.get(Object(error), 'message')) };
  }
  return { code: 'none', message: '' };
};

describe('DOC-01 the declaration of a document', () => {
  it('MOD-14 DOC-01 keeps what it is given: the entity that it prints, the permission that it needs and its template', () => {
    const def = defineDocument(base());
    expect(def).toMatchObject({ name: 'sales.invoice', entity: 'sales.Invoice', permission: 'sales.invoice.print' });
    expect(def.template.href).toBe('file:///srv/app/documents/invoice.ts');
    expect(def.label['vi']).toBe('Hóa đơn');
  });

  it.each(['invoice', 'Sales.invoice', 'sales.', '.invoice', 'sales.invoice.copy', 'sales.1invoice', ''])(
    'DOC-01 refuses the name "%s" with DOCUMENT_DEF_INVALID',
    (name) => {
      const found = refusal(base({ name }));
      expect(found.code).toBe('DOCUMENT_DEF_INVALID');
      expect(found.message).toContain('sales.invoice');
    },
  );

  it('DOC-01 refuses a document with no entity, no permission or no English label', () => {
    expect(refusal(base({ entity: '' })).code).toBe('DOCUMENT_DEF_INVALID');
    expect(refusal(base({ permission: '' })).code).toBe('DOCUMENT_DEF_INVALID');
    expect(refusal(base({ label: { vi: 'Hóa đơn' } })).code).toBe('DOCUMENT_DEF_INVALID');
  });

  it('DOC-01 refuses a template that is not a file, because a thread loads it and a caller must never choose what runs', () => {
    for (const href of ['https://example.test/invoice.js', 'data:text/javascript,export default 1']) {
      const found = refusal(base({ template: new URL(href) }));
      expect(found.code).toBe('DOCUMENT_DEF_INVALID');
      expect(found.message).toContain('template');
    }
  });

  it('DOC-01 refuses a .tsx template, which a thread cannot load, and says to write it with createElement or to build it', () => {
    for (const file of ['invoice.tsx', 'invoice.jsx']) {
      const found = refusal(base({ template: new URL(`file:///srv/app/documents/${file}`) }));
      expect(found.code).toBe('DOCUMENT_DEF_INVALID');
      expect(found.message).toMatch(/createElement|build/);
    }
  });

  it('DOC-01 accepts a .ts, .js or .mjs template', () => {
    for (const file of ['invoice.ts', 'invoice.js', 'invoice.mjs'])
      expect(refusal(base({ template: new URL(`file:///srv/app/documents/${file}`) })).code).toBe('none');
  });
});
