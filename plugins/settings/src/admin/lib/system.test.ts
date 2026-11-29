/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/lib/system.test.ts
 * @description Tests of what the system screen reads and searches (UI-29, CFG-05).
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

import { createAdminClient } from '@bieberkit/admin-core';
import { describe, expect, it } from 'vitest';
import { findVariables, readReport, systemApi } from './system.ts';
import type { Variable } from './system.ts';

const variable = (key: string, description: string): Variable => ({ key, description, secret: false, set: false });

describe('CFG-05 UI-29 the report of the system', () => {
  it('UI-19 reads what is there and takes nothing for granted', () => {
    expect(readReport({})).toEqual({ application: {}, services: [], plugins: [], variables: [] });
    const read = readReport({
      application: { name: 'demo', roles: ['web', 'worker'] },
      services: [{ name: 'mail', driver: 'smtp', status: 'down', problem: 'refused' }, 'noise'],
      plugins: [{ name: 'p', version: '1.0.0', permissions: ['p.read'] }],
      variables: [{ key: 'A', description: 'The A', secret: true, set: true }],
    });
    expect(read.application).toEqual({ name: 'demo', roles: 'web, worker' });
    expect(read.services).toEqual([{ name: 'mail', driver: 'smtp', status: 'down', problem: 'refused' }]);
    expect(read.plugins).toEqual([{ name: 'p', version: '1.0.0', permissions: ['p.read'] }]);
    expect(read.variables).toEqual([{ key: 'A', description: 'The A', secret: true, set: true }]);
  });

  it('UI-29 finds a variable by a part of its name or of what it is for, in any case', () => {
    const all = [variable('SMTP_URL', 'SMTP connection URL'), variable('APP_URL', 'Public address, for links')];
    expect(findVariables(all, ' smtp ').map((found) => found.key)).toEqual(['SMTP_URL']);
    expect(findVariables(all, 'LINKS').map((found) => found.key)).toEqual(['APP_URL']);
    expect(findVariables(all, '')).toEqual(all);
  });

  it('CFG-05 asks the report and the test of the mail by their routes', async () => {
    const calls: string[] = [];
    const client = createAdminClient({
      fetch: async (input, init) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        calls.push(`${String(init?.method)} ${url}`);
        const data = url.endsWith('test-mail') ? { sent: true, to: 'a@x.co' } : { application: { name: 'demo' } };
        return Response.json({ data });
      },
    });
    const api = systemApi(client);
    expect((await api.report()).application).toEqual({ name: 'demo' });
    expect(await api.testMail()).toEqual({ sent: true, to: 'a@x.co' });
    expect(calls).toEqual(['GET /api/v1/settings/system', 'POST /api/v1/settings/system/test-mail']);
  });
});
