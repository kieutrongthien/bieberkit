/**
 * BieberKit
 *
 * @file        packages/cli/src/check/privacy.test.ts
 * @description Tests of the privacy rule of bieberkit check: the inventory of every pii field with its entity and retention rule, in a fixed order (PDP-01).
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

import { afterEach, expect, it } from 'vitest';
import { runCli } from '../run.ts';
import { makeProject } from '../testing/project.ts';
import type { Fixture } from '../testing/project.ts';

const fixtures: Fixture[] = [];
afterEach(() => {
  for (const fixture of fixtures.splice(0)) fixture.cleanup();
});

const MODULE = `
import { defineModule } from '@bieberkit/core';
import { defineEntity, f } from '@bieberkit/data';

const Customer = defineEntity({
  name: 'crm.Customer',
  table: 'crm_customers',
  fields: {
    id: f.id(),
    name: f.string({ max: 50 }),
    email: f.email().pii(),
    phone: f.string({ max: 20 }).optional().encrypted().pii(),
  },
});
const Account = defineEntity({
  name: 'crm.Account',
  table: 'crm_accounts',
  fields: { id: f.id(), code: f.string({ max: 20 }), taxId: f.string({ max: 20 }).optional().pii() },
});
const Plain = defineEntity({ name: 'crm.Plain', table: 'crm_plain', fields: { id: f.id(), title: f.string({ max: 20 }) } });

export default defineModule({ name: 'crm', entities: [Customer, Account, Plain] });
`;

async function run(args: string[], module = MODULE) {
  const fixture = makeProject({ files: { 'apps/server/src/modules/crm/module.ts': module } });
  fixtures.push(fixture);
  const out: string[] = [];
  const code = await runCli(['check', 'privacy', ...args], {
    stdout: (text) => out.push(text),
    stderr: () => {},
    cwd: fixture.root,
  });
  return { code, out: out.join('') };
}

const inventoryOf = (out: string): Record<string, unknown>[] => {
  const reports: unknown = Reflect.get(Object(Reflect.get(Object(JSON.parse(out)), 'data')), 'reports');
  const list: unknown = Reflect.get(Object(reports), 'privacy');
  return Array.isArray(list) ? list : [];
};

it('PDP-01 check privacy lists every pii field with its entity, key, whether it is encrypted and its retention rule, in a fixed order', async () => {
  const { code, out } = await run(['--json']);
  expect(code).toBe(0);
  expect(inventoryOf(out)).toEqual([
    { entity: 'crm.Account', field: 'taxId', key: 'taxId', encrypted: false, retention: 'none' },
    { entity: 'crm.Customer', field: 'email', key: 'email', encrypted: false, retention: 'none' },
    { entity: 'crm.Customer', field: 'phone', key: 'phone', encrypted: true, retention: 'none' },
  ]);
});

it('PDP-01 the text form has one line for each field, and never a field that is not pii', async () => {
  const { code, out } = await run([]);
  expect(code).toBe(0);
  const lines = out.split('\n').filter((line) => line.startsWith('pii '));
  expect(lines).toEqual([
    'pii crm.Account.taxId  encrypted: no   retention: none',
    'pii crm.Customer.email  encrypted: no   retention: none',
    'pii crm.Customer.phone  encrypted: yes  retention: none',
  ]);
  expect(out).not.toContain('crm.Plain');
  expect(out).not.toContain('crm.Customer.name');
});

it('PDP-01 a project with no pii field has an empty inventory and passes', async () => {
  const { code, out } = await run(
    ['--json'],
    MODULE.replace(/email: f\.email\(\)\.pii\(\)/, 'email: f.email()')
      .replace(/\.encrypted\(\)\.pii\(\)/, '.encrypted()')
      .replace(/\.optional\(\)\.pii\(\)/, '.optional()'),
  );
  expect(code).toBe(0);
  expect(inventoryOf(out)).toEqual([]);
});

it('PDP-01 a whole check, with no rule named, gives the inventory with the other rules', async () => {
  const fixture = makeProject({ files: { 'apps/server/src/modules/crm/module.ts': MODULE } });
  fixtures.push(fixture);
  const out: string[] = [];
  await runCli(['check', '--json'], { stdout: (text) => out.push(text), stderr: () => {}, cwd: fixture.root });
  const data = Object(Object(JSON.parse(out.join(''))).data);
  expect(data.rules).toContain('privacy');
  expect(inventoryOf(out.join(''))).toHaveLength(3);
});

const RETAINED = `
import { defineModule } from '@bieberkit/core';
import { defineEntity, f } from '@bieberkit/data';

const Customer = defineEntity({
  name: 'crm.Customer',
  table: 'crm_customers',
  fields: { id: f.id(), email: f.email().pii(), updatedAt: f.updatedAt() },
  retention: { after: '24 months', action: 'anonymize' },
});
const Account = defineEntity({
  name: 'crm.Account',
  table: 'crm_accounts',
  fields: { id: f.id(), taxId: f.string({ max: 20 }).optional().pii() },
});

export default defineModule({ name: 'crm', entities: [Customer, Account] });
`;

const PRIVACY = {
  name: '@bieberkit/plugin-privacy',
  options: '{ parse: (input) => input }',
};

async function runWith(requireRetention: boolean | undefined, args: string[] = ['--json']) {
  const entry =
    requireRetention === undefined
      ? '"@bieberkit/plugin-privacy"'
      : `["@bieberkit/plugin-privacy", { requireRetention: ${String(requireRetention)} }]`;
  const fixture = makeProject({
    plugins: [PRIVACY],
    entries: [entry],
    files: { 'apps/server/src/modules/crm/module.ts': RETAINED },
  });
  fixtures.push(fixture);
  const out: string[] = [];
  const code = await runCli(['check', 'privacy', ...args], {
    stdout: (text) => out.push(text),
    stderr: () => {},
    cwd: fixture.root,
  });
  return { code, out: out.join('') };
}

it('PDP-01 PDP-04 the inventory prints the retention rule of a field in words, and none for an entity with no rule', async () => {
  const { out } = await runWith(undefined);
  expect(inventoryOf(out)).toEqual([
    { entity: 'crm.Account', field: 'taxId', key: 'taxId', encrypted: false, retention: 'none' },
    {
      entity: 'crm.Customer',
      field: 'email',
      key: 'email',
      encrypted: false,
      retention: '24 months from updatedAt, anonymize',
    },
  ]);
});

it('PDP-01 without `requireRetention` a field with no rule is a warning, and the check passes', async () => {
  const { code, out } = await runWith(undefined, []);
  expect(code).toBe(0);
  expect(out).toContain('BK_PII_NO_RETENTION');
  expect(out).toContain('crm.Account.taxId');
});

it('PDP-01 with `requireRetention` a field with no rule is the error BK_PII_NO_RETENTION, and the exit code is 3', async () => {
  const { code, out } = await runWith(true, []);
  expect(code).toBe(3);
  expect(out).toContain('BK_PII_NO_RETENTION');
  expect(out).toContain('crm.Account.taxId');
  expect(out).not.toContain('crm.Customer.email  BK_PII_NO_RETENTION');
});

it('PDP-01 with `requireRetention` and a rule on every entity that has a pii field, the check passes', async () => {
  const fixture = makeProject({
    plugins: [PRIVACY],
    entries: ['["@bieberkit/plugin-privacy", { requireRetention: true }]'],
    files: {
      'apps/server/src/modules/crm/module.ts': RETAINED.replace(
        'fields: { id: f.id(), taxId: f.string({ max: 20 }).optional().pii() },',
        "fields: { id: f.id(), taxId: f.string({ max: 20 }).optional().pii(), updatedAt: f.updatedAt() },\n  retention: { after: '5 years', action: 'anonymize' },",
      ),
    },
  });
  fixtures.push(fixture);
  const code = await runCli(['check', 'privacy'], { stdout: () => {}, stderr: () => {}, cwd: fixture.root });
  expect(code).toBe(0);
});
