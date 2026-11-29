/**
 * BieberKit
 *
 * @file        packages/core/src/settings/setting-fallback.test.ts
 * @description Tests of what a setting is when nobody has set it: the variable of the server that it names, else its own default, also for code that reads it with no settings service (SET-01, SET-05, CFG-01).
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
import { defineSetting } from './define-setting.ts';
import { readSetting, settingFallback } from './setting-fallback.ts';

const label = { en: 'A setting' } as const;
const size = defineSetting({
  key: 'media.max-mb',
  type: 'number',
  default: 25,
  min: 1,
  max: 100,
  env: 'MAX_MB',
  label,
});
const quota = defineSetting({ key: 'media.quota-mb', type: 'number', default: 0, min: 0, env: 'QUOTA_MB', label });

describe('SET-01 the bounds of a number', () => {
  it('SET-01 refuses a number outside of them, and one that is not whole where they are whole', () => {
    expect(size.check(1)).toBe(1);
    expect(size.check(100)).toBe(100);
    for (const value of [0, 101, 2.5]) expect(() => size.check(value)).toThrow(/media.max-mb/);
    expect([size.min, size.max, quota.max]).toEqual([1, 100, undefined]);
  });

  it('SET-01 refuses a declaration whose bounds are the wrong way round, or whose default is outside of them', () => {
    const bad = (bounds: { readonly min?: number; readonly max?: number }) => () =>
      defineSetting({ key: 'a.b', type: 'number', default: 5, label, ...bounds });
    expect(bad({ min: 10, max: 1 })).toThrow(/min/);
    expect(bad({ min: 6 })).toThrow(/default/);
  });
});

describe('SET-05 what a setting is when nobody has set it', () => {
  it('SET-05 CFG-01 is the variable of the server that it names, and else its own default', () => {
    expect(size.env).toBe('MAX_MB');
    expect(settingFallback(size, { MAX_MB: 40 })).toBe(40);
    expect(settingFallback(size, {})).toBe(25);
    expect(settingFallback(quota, { QUOTA_MB: undefined })).toBe(0);
    // A value that the setting would refuse is not taken: the server checked its own variables by other rules.
    expect(settingFallback(size, { MAX_MB: 'much' })).toBe(25);
  });

  it('SET-05 is read from the settings service where there is one, and from the variables where there is none', async () => {
    const asked: unknown[] = [];
    const services = {
      settings: {
        get: async (def: { key: string }, where?: object) => {
          asked.push([def.key, where]);
          return 60;
        },
      },
      pluginEnv: { MAX_MB: 40 },
    };
    expect(await readSetting(services, size, { tenantId: 't' })).toBe(60);
    expect(asked).toEqual([['media.max-mb', { tenantId: 't' }]]);
    expect(await readSetting({ pluginEnv: { MAX_MB: 40 } }, size)).toBe(40);
    // The variables of the framework are in the configuration.
    expect(await readSetting({ config: { QUOTA_MB: 7 }, pluginEnv: {} }, quota)).toBe(7);
    // A container throws for a service that nobody registered.
    const container = Object.defineProperty({ pluginEnv: {} }, 'settings', {
      get: () => {
        throw new Error('not registered');
      },
    });
    expect(await readSetting(container, size)).toBe(25);
  });
});
