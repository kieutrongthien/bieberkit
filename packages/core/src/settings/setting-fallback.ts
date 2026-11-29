/**
 * BieberKit
 *
 * @file        packages/core/src/settings/setting-fallback.ts
 * @description What a setting is while nobody has set it, and how code reads a setting whether or not the settings plugin is installed (SET-05, CFG-01).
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

import { ContainerError } from '../errors/errors.ts';
import type { SettingDef } from './define-setting.ts';

type Values = Readonly<Record<string, unknown>>;

/** The variable of the server that `def` names, when it is there and the setting accepts it, else the default of `def`. */
export function settingFallback<T>(def: SettingDef<T>, variables: Values): T {
  const found = def.env === undefined ? undefined : variables[def.env];
  if (found === undefined) return def.default;
  try {
    return def.check(found);
  } catch {
    // The server checked its variables by its own rules: a value that the setting refuses is not the value of the setting.
    return def.default;
  }
}

/**
 * A service of a container, or `undefined` for one that nobody registered, which a container throws for. Any other refusal is
 * thrown: taken for "not installed", it would leave aside what an administrator stored without a word.
 */
function serviceOf(services: object, name: string): unknown {
  try {
    return Reflect.get(services, name);
  } catch (error) {
    if (error instanceof ContainerError && error.code === 'CORE_SERVICE_MISSING') return undefined;
    throw error;
  }
}

const valuesOf = (value: unknown): Values => (typeof value === 'object' && value !== null ? { ...value } : {});

/**
 * The value of a setting for the code of a plugin or of the framework, which may not know whether the project has the settings
 * plugin (PLG-01). With it, the settings service answers (SET-05). Without it, the variables of the framework (`config`) and of
 * the plugins (`pluginEnv`) do.
 */
export async function readSetting<T>(
  services: object,
  def: SettingDef<T>,
  where?: { readonly tenantId?: string | undefined },
): Promise<T> {
  const settings: unknown = serviceOf(services, 'settings');
  const get: unknown = typeof settings === 'object' && settings !== null ? Reflect.get(settings, 'get') : undefined;
  if (typeof get === 'function') {
    // The service gives the type of the declaration that it was asked for (SET-05).
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    return (await Reflect.apply(get, settings, where === undefined ? [def] : [def, where])) as T;
  }
  return settingFallback(def, {
    ...valuesOf(serviceOf(services, 'config')),
    ...valuesOf(serviceOf(services, 'pluginEnv')),
  });
}

/** `readSetting` for a service of a plugin: it is the `settingReader` of the container (SET-05). */
export interface SettingReader {
  read<T>(def: SettingDef<T>, where?: { readonly tenantId?: string | undefined }): Promise<T>;
}

/**
 * A reader over all the services of a container. They are asked for when a setting is read, not when the reader is made: a
 * service is made before the container is ready, and may declare only what the project is sure to have (CORE-07).
 */
export const createSettingReader = (services: () => object): SettingReader => ({
  read: (def, where) => readSetting(services(), def, where),
});
