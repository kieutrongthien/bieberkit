/**
 * BieberKit
 *
 * @file        packages/server/src/system.test.ts
 * @description Tests of what the server says about itself to an administrator: no secret leaves it, a service that is down says why without one, and the test mail goes to the one who asked, at a limit (CFG-05, SEC-09).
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
import { defineEnv, env } from '@bieberkit/core';
import { createSystemService } from './system.ts';
import type { SystemInput } from './system.ts';

const SECRET = 'sk-very-secret-value';

const schema = defineEnv({
  APP_NAME: env.string().default('app').describe('Name'),
  DATABASE_URL: env.string().secret().optional().describe('Database'),
  SMTP_URL: env.string().secret().optional().describe('Mail'),
  // Not marked as a secret, and named as one: it is held back all the same.
  CRM_API_TOKEN: env.string().optional().describe('Token of a plugin'),
  CRM_ENDPOINT: env.string().optional().describe('Where the plugin calls'),
  CRM_HOOKS: env.string().optional().describe('Hooks'),
});

const passes = async (): Promise<void> => undefined;

function input(over: Partial<SystemInput> = {}): SystemInput {
  return {
    application: {
      name: 'demo',
      version: '1.2.3',
      environment: 'production',
      url: 'https://app.example.test',
      node: 'v24.12.0',
      roles: ['web'],
      startedAt: '2026-11-29T00:00:00.000Z',
    },
    plugins: [{ name: '@acme/plugin-crm', version: '2.0.0', permissions: ['crm.read'] }],
    schema,
    values: {
      APP_NAME: 'demo',
      DATABASE_URL: `postgres://app:${SECRET}@db/app`,
      CRM_API_TOKEN: `token-${SECRET}`,
      CRM_ENDPOINT: 'https://robot:hunter22@crm.example.test/v1',
    },
    drivers: { database: 'postgres', cache: 'redis', queue: 'redis', storage: 's3', mail: 'smtp' },
    checks: { database: passes, cache: passes, storage: passes, mail: passes },
    secrets: [`postgres://app:${SECRET}@db/app`, `token-${SECRET}`],
    sendMail: passes,
    emailOf: async (userId) => (userId === 'u1' ? 'ada@example.test' : undefined),
    limit: passes,
    ...over,
  };
}

describe('CFG-05 SEC-09 what the server says about itself', () => {
  it('CFG-05 says of a secret only whether it is set, also of one that only its name tells', async () => {
    const report = await createSystemService(input()).report();
    const of = (key: string) => report.variables.find((variable) => variable.key === key);
    expect(of('DATABASE_URL')).toEqual({ key: 'DATABASE_URL', description: 'Database', secret: true, set: true });
    expect(of('SMTP_URL')).toMatchObject({ secret: true, set: false });
    expect(of('CRM_API_TOKEN')).toEqual({
      key: 'CRM_API_TOKEN',
      description: 'Token of a plugin',
      secret: true,
      set: true,
    });
    expect(of('APP_NAME')).toMatchObject({ secret: false, set: true, value: 'demo', default: 'app' });
    // A login in an address is a secret wherever it is written.
    expect(of('CRM_ENDPOINT')?.value).toBe('https://***@crm.example.test/v1');
    expect(of('CRM_HOOKS')).toEqual({ key: 'CRM_HOOKS', description: 'Hooks', secret: false, set: false });
    const written = JSON.stringify(report);
    for (const secret of [SECRET, 'hunter22']) expect(written).not.toContain(secret);
  });

  it('SEC-09 says why a service is down without a secret, and does not wait for one that hangs', async () => {
    const report = await createSystemService(
      input({
        checks: {
          database: async () => {
            throw new Error(`connect failed for postgres://app:${SECRET}@db/app and key token-${SECRET}`);
          },
          cache: () => new Promise<void>(() => undefined),
          storage: passes,
          mail: passes,
        },
        waitMs: 20,
      }),
    ).report();
    expect(report.services.map((service) => [service.name, service.driver, service.status])).toEqual([
      ['database', 'postgres', 'down'],
      ['cache', 'redis', 'down'],
      ['queue', 'redis', 'unchecked'],
      ['storage', 's3', 'ok'],
      ['mail', 'smtp', 'ok'],
    ]);
    expect(report.services[0]?.problem).toContain('connect failed');
    expect(report.services[1]?.problem).toBe('No answer within 20 ms.');
    expect(JSON.stringify(report)).not.toContain(SECRET);
    expect(report.plugins).toEqual([{ name: '@acme/plugin-crm', version: '2.0.0', permissions: ['crm.read'] }]);
  });

  it('SEC-09 the test mail goes to the address of the one who asked, and a failure says why without a secret', async () => {
    const sent: string[] = [];
    const works = createSystemService(input({ sendMail: async (to) => void sent.push(to) }));
    expect(await works.testMail('u1')).toEqual({ sent: true, to: 'ada@example.test' });
    expect(sent).toEqual(['ada@example.test']);
    const broken = createSystemService(
      input({
        sendMail: async () => {
          throw new Error(`535 refused for token-${SECRET}`);
        },
      }),
    );
    expect(await broken.testMail('u1')).toEqual({
      sent: false,
      to: 'ada@example.test',
      problem: '535 refused for ***',
    });
    await expect(works.testMail('nobody')).rejects.toMatchObject({ code: 'SYSTEM_NO_ADDRESS', status: 409 });
  });

  it('SEC-09 OPS-02 sends nothing once the limit of the person is passed', async () => {
    const sent: string[] = [];
    const service = createSystemService(
      input({
        limit: async (userId) => {
          throw new Error(`limited: ${userId}`);
        },
        sendMail: async (to) => void sent.push(to),
      }),
    );
    await expect(service.testMail('u1')).rejects.toThrow('limited: u1');
    expect(sent).toEqual([]);
  });
});
