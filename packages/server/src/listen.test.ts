/**
 * BieberKit
 *
 * @file        packages/server/src/listen.test.ts
 * @description Tests of the address that the processes listen on: dev on this machine alone, the roles of production on every address, and APP_HOST (OBS-04, spec 5.2).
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

import { connect } from 'node:net';
import { networkInterfaces } from 'node:os';
import { installNetworkGuard } from '@bieberkit/testing';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { boot } from './boot.ts';
import type { Running } from './boot.ts';
import { makeProject, testEnv } from './testing/project.ts';
import type { Fixture } from './testing/project.ts';

const fixtures: Fixture[] = [];
const running: Running[] = [];
afterEach(async () => {
  for (const one of running.splice(0)) await one.stop();
  for (const fixture of fixtures.splice(0)) fixture.cleanup();
});

/** An address of this machine that others on its network reach it by. A machine with no network has none. */
const outside = Object.values(networkInterfaces())
  .flatMap((list) => list ?? [])
  .find((entry) => entry.family === 'IPv4' && !entry.internal)?.address;

const reaches = (host: string, port: number | undefined): Promise<boolean> =>
  new Promise((resolve) => {
    const socket = connect({ host, port: port ?? 0 });
    const done = (reached: boolean): void => {
      socket.destroy();
      resolve(reached);
    };
    socket.setTimeout(2000, () => done(false));
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
  });

async function start(role: 'dev' | 'web', extra: Record<string, string> = {}): Promise<Running> {
  const fixture = makeProject();
  fixtures.push(fixture);
  const env = await testEnv(fixture.root, extra);
  if (role === 'web') {
    const migrated = await boot({ role: 'migrate', cwd: fixture.root, env });
    await migrated.stop();
  }
  const one = await boot({ role, cwd: fixture.root, env });
  running.push(one);
  return one;
}

describe.skipIf(outside === undefined)('the address that a process listens on', () => {
  const lan = outside ?? '';
  // The guard of the tests keeps them on this machine, and this address is this machine, as others reach it (TST-03).
  // What `beforeAll` answers takes the allowance away again after the cases.
  beforeAll(() => installNetworkGuard({ allow: [lan] }));

  it('5.2 dev answers this machine alone, its API and its metrics: a network gets no development server', async () => {
    const one = await start('dev');
    expect(await reaches('127.0.0.1', one.port)).toBe(true);
    expect(await reaches(lan, one.port)).toBe(false);
    expect(await reaches('127.0.0.1', one.metricsPort)).toBe(true);
    expect(await reaches(lan, one.metricsPort)).toBe(false);
  });

  it('5.2 APP_HOST opens dev to the network, as inside a container', async () => {
    const one = await start('dev', { APP_HOST: '0.0.0.0' });
    expect(await reaches(lan, one.port)).toBe(true);
    expect(await reaches(lan, one.metricsPort)).toBe(true);
  });

  it('DEP-05 the web role answers on every address, as the proxy and the scraper of its containers need', async () => {
    const one = await start('web');
    expect(await reaches(lan, one.port)).toBe(true);
    expect(await reaches(lan, one.metricsPort)).toBe(true);
  });
});
