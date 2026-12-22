/**
 * BieberKit
 *
 * @file        packages/cli/src/check/custom-fields.test.ts
 * @description Tests of the rule that warns when custom fields are opted in without a permission of the field (CF-04, AUTHZ-02).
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

/** What `customFields` of the plugin makes: one field with the widget of custom fields, and the permissions that it was given. */
const module = (permissions: string): string => `
import { defineModule } from '@bieberkit/core';
import { defineEntity, defineExtension, f } from '@bieberkit/data';
import * as z from 'zod/mini';

const Deal = defineEntity({ name: 'crm.Deal', table: 'crm_deals', fields: { id: f.id(), name: f.string({ max: 50 }) } });
const Note = defineEntity({ name: 'crm.Note', table: 'crm_notes', fields: { id: f.id(), text: f.string({ max: 50 }) } });
const custom = (table: string, permissions: Record<string, unknown>) =>
  defineExtension({
    table,
    fields: { customFields: f.custom({ column: { type: 'json' }, jsonSchema: { type: 'object' }, zod: z.record(z.string(), z.unknown()), tsType: 'Record<string, unknown>', admin: { widget: 'custom-fields' } }).optional() },
    ...(Object.keys(permissions).length === 0 ? {} : { permissions: { fields: { customFields: permissions } } }),
  });
const other = defineExtension({ table: 'crm_note_ext', fields: { color: f.string({ max: 10 }).optional() } });

export default defineModule({
  name: 'crm',
  entities: [Deal, Note],
  extends: { 'crm.Deal': custom('cf_crm_deal', ${permissions}), 'crm.Note': other },
});
`;

async function run(permissions: string) {
  const fixture = makeProject({ files: { 'apps/server/src/modules/crm/module.ts': module(permissions) } });
  fixtures.push(fixture);
  const out: string[] = [];
  const code = await runCli(['check', 'custom-fields', '--json'], {
    stdout: (text) => out.push(text),
    stderr: () => {},
    cwd: fixture.root,
  });
  const violations: unknown = Reflect.get(Object(Reflect.get(Object(JSON.parse(out.join(''))), 'data')), 'violations');
  return { code, violations: Array.isArray(violations) ? violations.map(Object) : [] };
}

it('CF-04 AUTHZ-02 an entity that opts in to custom fields without a permission to read them gets a warning that does not fail the check', async () => {
  const { code, violations } = await run('{}');
  expect(code).toBe(0);
  expect(violations).toHaveLength(1);
  expect(violations[0]).toMatchObject({
    rule: 'custom-fields',
    code: 'BK_CF_NO_FIELD_PERMISSION',
    severity: 'warning',
  });
  expect(String(violations[0]?.['message'])).toContain('crm.Deal');
});

it('CF-04 AUTHZ-02 a read permission, and a read permission with an update one, are as the project meant it', async () => {
  for (const permissions of [
    "{ read: 'crm.deal.read-custom' }",
    "{ read: 'crm.deal.read-custom', update: 'crm.deal.write-custom' }",
  ]) {
    const { code, violations } = await run(permissions);
    expect([code, violations]).toEqual([0, []]);
  }
});
