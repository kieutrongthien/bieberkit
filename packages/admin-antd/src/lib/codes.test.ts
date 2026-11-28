/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/codes.test.ts
 * @description Tests of the name that a person reads for a code: a written one, one made from the metadata, or the code as words (UI-39).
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

import type { MetaEntity } from '@bieberkit/admin-core';
import { describe, expect, it } from 'vitest';
import { codeLabel, fieldLabel, writtenLabel } from './codes.ts';
import type { CodeSources } from './codes.ts';

const VERBS: Readonly<Record<string, string>> = { read: 'view', create: 'create', manage: 'manage' };

const entity = (name: string, label: string): MetaEntity => ({
  name,
  path: '/api/v1/crm/x',
  label: { en: label },
  operations: { list: true, get: true, create: true, update: true, delete: true },
  can: { read: true, create: true, update: true, delete: true },
  softDelete: false,
  tenant: false,
  list: [],
  form: [],
  fields: [],
});

const sources: CodeSources = {
  texts: {
    'crm.codes.permission.crm.ticket.close': 'Close tickets',
    'crm.codes.module.crm': 'Sales',
    'users.codes.audit.auth.session.created': 'Signed in',
  },
  entities: [entity('crm.Ticket', 'Ticket'), entity('crm.TicketNote', 'Note of a ticket')],
  locale: 'en',
  verb: (name) => VERBS[name],
};

describe('UI-39 the name of a code', () => {
  it('UI-39 a label that a part writes wins, whichever part writes it', () => {
    expect(codeLabel(sources, 'permission', 'crm.ticket.close')).toBe('Close tickets');
    expect(codeLabel(sources, 'module', 'crm')).toBe('Sales');
    expect(codeLabel(sources, 'audit', 'auth.session.created')).toBe('Signed in');
  });

  it('UI-39 a permission of an entity without one takes the label of the entity and the word of the verb', () => {
    expect(codeLabel(sources, 'permission', 'crm.ticket.read')).toBe('Ticket: view');
    expect(codeLabel(sources, 'permission', 'crm.ticket_note.create')).toBe('Note of a ticket: create');
  });

  it('UI-39 what nothing knows becomes words, and never nothing', () => {
    expect(codeLabel(sources, 'permission', 'shop.price_list.approve')).toBe('Price list: approve');
    expect(codeLabel(sources, 'permission', 'shop.manage')).toBe('Shop: manage');
    expect(codeLabel(sources, 'audit', 'billing.invoice.voided')).toBe('Invoice: voided');
    expect(codeLabel(sources, 'module', 'price-lists')).toBe('Price lists');
    expect(codeLabel(sources, 'entity', 'authUser')).toBe('Auth user');
    expect(codeLabel(sources, 'value', 'monthly_total')).toBe('Monthly total');
    expect(codeLabel(sources, 'value', '')).toBe('');
    expect(codeLabel(sources, 'permission', 'odd')).toBe('Odd');
  });
});

describe('UI-39 whether a part wrote the name of a code', () => {
  it('UI-39 gives the written name, and nothing for one that would be made', () => {
    expect(writtenLabel(sources, 'audit', 'auth.session.created')).toBe('Signed in');
    expect(writtenLabel(sources, 'audit', 'crm.Ticket.create')).toBeUndefined();
  });

  it('UI-39 names an entity by the label that the metadata has', () => {
    expect(codeLabel(sources, 'entity', 'crm.TicketNote')).toBe('Note of a ticket');
    // One that the metadata does not have stays the words of its code.
    expect(codeLabel(sources, 'entity', 'shop.PriceList')).toBe('Shop price list');
  });
});

const field = (key: string, kind = 'string'): { key: string; kind: string } => ({ key, kind });

describe('UI-39 the name of a field of an entity', () => {
  it('UI-39 is the one that a part writes for that field of that entity', () => {
    const written = { ...sources, texts: { 'crm.codes.field.crm.Ticket.dueOn': 'Due' } };
    expect(fieldLabel(written, 'crm.Ticket', field('dueOn'))).toBe('Due');
    // The same key of another entity is not it.
    expect(fieldLabel(written, 'crm.Account', field('dueOn'))).toBe('Due on');
  });

  it('UI-39 else is the words of its key, and a relation is named without the "id" of its key', () => {
    expect(fieldLabel(sources, 'crm.Ticket', field('title'))).toBe('Title');
    expect(fieldLabel(sources, 'crm.Ticket', field('createdAt', 'dateTime'))).toBe('Created at');
    expect(fieldLabel(sources, 'crm.Ticket', field('accountId', 'belongsTo'))).toBe('Account');
    // Only a relation: another field that ends so is named as it is.
    expect(fieldLabel(sources, 'crm.Ticket', field('taxId'))).toBe('Tax id');
    expect(fieldLabel(sources, 'crm.Ticket', field('id', 'id'))).toBe('Id');
  });
});
