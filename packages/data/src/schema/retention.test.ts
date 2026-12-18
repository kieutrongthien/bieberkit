/**
 * BieberKit
 *
 * @file        packages/data/src/schema/retention.test.ts
 * @description Tests of the retention rule and the subject field of an entity: how they are read, and what is refused at declaration (PDP-03, PDP-04).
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
import { defineEntity } from './define-entity.ts';
import type { EntityOptions } from './define-entity.ts';
import { f } from './fields.ts';
import { retentionOf } from './retention.ts';

const base = (extra: Partial<EntityOptions<'crm.Customer'>> = {}): EntityOptions<'crm.Customer'> => ({
  name: 'crm.Customer',
  table: 'crm_customers',
  fields: {
    id: f.id(),
    name: f.string({ max: 50 }),
    email: f.email().pii(),
    phone: f.string({ max: 20 }).optional().pii(),
    seen: f.date().optional(),
    createdAt: f.createdAt(),
    updatedAt: f.updatedAt(),
  },
  ...extra,
});

const refusal = (options: EntityOptions<'crm.Customer'>): { code: string; message: string } => {
  try {
    defineEntity(options);
  } catch (error) {
    return { code: String(Reflect.get(Object(error), 'code')), message: String(Reflect.get(Object(error), 'message')) };
  }
  return { code: 'none', message: '' };
};

const withBorn = (born: ReturnType<typeof f.date>) => ({
  id: f.id(),
  email: f.email().pii(),
  born,
  updatedAt: f.updatedAt(),
});

describe('PDP-04 the retention rule of an entity', () => {
  it('PDP-04 is read as a count, a unit, the field that it counts from and the action', () => {
    const entity = defineEntity(base({ retention: { after: '24 months', action: 'anonymize' } }));
    expect(retentionOf(entity)).toEqual({ count: 24, unit: 'months', from: 'updatedAt', action: 'anonymize' });
  });

  it('PDP-04 counts from the field that the entity names, and takes days and years too', () => {
    expect(
      retentionOf(defineEntity(base({ retention: { after: '30 days', from: 'seen', action: 'delete' } }))),
    ).toEqual({ count: 30, unit: 'days', from: 'seen', action: 'delete' });
    expect(
      retentionOf(defineEntity(base({ retention: { after: '1 year', from: 'createdAt', action: 'anonymize' } }))),
    ).toMatchObject({ count: 1, unit: 'years', from: 'createdAt' });
  });

  it('PDP-04 an entity with no rule has none', () => {
    expect(retentionOf(defineEntity(base()))).toBeUndefined();
  });

  it.each(['24 weeks', '0 months', '-3 days', 'soon', '', '2.5 years'])(
    'PDP-04 refuses the period "%s" with DATA_ENTITY_INVALID that names `retention.after`',
    (after) => {
      const found = refusal(base({ retention: { after, action: 'anonymize' } }));
      expect(found.code).toBe('DATA_ENTITY_INVALID');
      expect(found.message).toContain('retention.after');
    },
  );

  it('PDP-04 refuses a `from` that is not a date field of the entity', () => {
    for (const from of ['name', 'nowhere']) {
      const found = refusal(base({ retention: { after: '3 months', from, action: 'delete' } }));
      expect(found.code).toBe('DATA_ENTITY_INVALID');
      expect(found.message).toContain('retention.from');
    }
  });

  it('PDP-04 refuses `anonymize` on an entity that has no pii field, because there is nothing to anonymize', () => {
    const found = refusal({
      name: 'crm.Customer',
      table: 'crm_customers',
      fields: { id: f.id(), updatedAt: f.updatedAt() },
      retention: { after: '3 months', action: 'anonymize' },
    });
    expect(found.code).toBe('DATA_ENTITY_INVALID');
    expect(found.message).toContain('pii');
  });

  it('PDP-04 refuses `anonymize` when a required pii field is of a kind that has no safe placeholder, and accepts it when the field is optional', () => {
    const required = refusal({
      name: 'crm.Customer',
      table: 'crm_customers',
      fields: withBorn(f.date().pii()),
      retention: { after: '3 months', action: 'anonymize' },
    });
    expect(required.code).toBe('DATA_ENTITY_INVALID');
    expect(required.message).toContain('born');
    expect(
      refusal({
        name: 'crm.Customer',
        table: 'crm_customers',
        fields: withBorn(f.date().optional().pii()),
        retention: { after: '3 months', action: 'anonymize' },
      }).code,
    ).toBe('none');
  });

  it('PDP-04 a rule of `delete` does not need a pii field', () => {
    expect(
      refusal({
        name: 'crm.Customer',
        table: 'crm_customers',
        fields: { id: f.id(), updatedAt: f.updatedAt() },
        retention: { after: '3 months', action: 'delete' },
      }).code,
    ).toBe('none');
  });
});

describe('PDP-03 the subject field of an entity', () => {
  it('PDP-03 names the field that finds the rows of a person, and is kept on the entity', () => {
    const entity = defineEntity(base({ subjectField: 'email' }));
    expect(entity.subjectField).toBe('email');
    expect(defineEntity(base()).subjectField).toBeUndefined();
  });

  it('PDP-03 refuses a field that is not there, or that is not a string or an email', () => {
    for (const subjectField of ['nowhere', 'seen', 'id']) {
      const found = refusal(base({ subjectField }));
      expect(found.code).toBe('DATA_ENTITY_INVALID');
      expect(found.message).toContain('subjectField');
    }
  });

  it('PDP-03 refuses a field that is not pii, because the export would name a person by what is not personal data', () => {
    const found = refusal(base({ subjectField: 'name' }));
    expect(found.code).toBe('DATA_ENTITY_INVALID');
    expect(found.message).toContain('subjectField');
  });
});
