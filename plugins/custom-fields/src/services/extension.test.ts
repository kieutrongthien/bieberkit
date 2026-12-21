/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/services/extension.test.ts
 * @description Tests of customFields: the extension that an entity opts in with, and what it refuses (CF-01, CF-02).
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
import { defineEntity, f, resolveExtensions } from '@bieberkit/data';
import { customFields } from '../index.ts';

const Invoice = defineEntity({
  name: 'sales.Invoice',
  table: 'sales_invoices',
  tenant: true,
  fields: { id: f.id(), number: f.string({ max: 20 }) },
  api: { list: true, get: true, create: true, update: true },
});

const codeOf = (run: () => unknown): unknown => {
  try {
    run();
    return undefined;
  } catch (error) {
    return Reflect.get(Object(error), 'code');
  }
};

describe('CF-01 customFields({ entity })', () => {
  it('CF-01 is an extension with one optional JSON field that the admin draws with the widget custom-fields', () => {
    const extension = customFields({ entity: 'sales.Invoice' });
    expect(extension.kind).toBe('extension');
    expect(extension.table).toBe('cf_sales_invoice');
    expect(Object.keys(extension.fields)).toEqual(['customFields']);
    const field = extension.fields['customFields'];
    expect(field).toMatchObject({ kind: 'custom', optional: true, admin: { widget: 'custom-fields' } });
    expect(field?.column).toMatchObject({ type: 'json' });
    expect(field?.jsonSchema).toMatchObject({ type: 'object' });
  });

  it('CF-01 gives the entity the field when it is resolved, and leaves the other fields as they are', () => {
    const { entities, extensions } = resolveExtensions(
      [Invoice],
      [{ module: 'sales', target: 'sales.Invoice', extension: customFields({ entity: 'sales.Invoice' }) }],
    );
    expect(Object.keys(entities[0]?.fields ?? {})).toEqual(['id', 'number', 'customFields']);
    expect(extensions).toHaveLength(1);
  });

  it('CF-01 refuses a name that is not <module>.<Entity>, and a table that would pass 40 characters, with DATA_EXTENSION_INVALID', () => {
    for (const entity of ['invoice', 'sales.', '.Invoice', 'sales.Invoice.Line', 'sales.A' + 'b'.repeat(40)])
      expect({ entity, thrown: codeOf(() => customFields({ entity })) }).toEqual({
        entity,
        thrown: 'DATA_EXTENSION_INVALID',
      });
  });

  it('CF-04 may name the permissions that read and write the values, which are the permissions of the field', () => {
    const extension = customFields({
      entity: 'sales.Invoice',
      read: 'sales.invoice.read-custom',
      update: 'sales.invoice.write-custom',
    });
    expect(extension.permissions.fields['customFields']).toEqual({
      read: 'sales.invoice.read-custom',
      update: 'sales.invoice.write-custom',
    });
    expect(customFields({ entity: 'sales.Invoice' }).permissions.fields).toEqual({});
  });
});
