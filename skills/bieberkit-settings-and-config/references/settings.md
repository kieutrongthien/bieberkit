<!--
  BieberKit

  @file        skills/bieberkit-settings-and-config/references/settings.md
  @description Reference of defineSetting: types, scopes, secrets, the env fallback and a compiled example.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# Settings

A setting is a value an administrator may change while the app runs. It is declared in code with its type, bounds, default and labels; the `settings` plugin stores the values, serves them and draws the screens (groups, search, where each value comes from). A project without the plugin still reads the default.

## Declaring

```ts title="apps/server/src/modules/crm/settings/digest.ts"
import { defineSetting } from '@bieberkit/core';
import type { SettingDef } from '@bieberkit/core';

/** The hour (UTC) at which the daily digest is made. */
export const digestHour: SettingDef<number> = defineSetting({
  key: 'crm.digest-hour',
  type: 'number',
  default: 6,
  min: 0,
  max: 23,
  label: { en: 'Digest hour', vi: 'Giờ gửi bản tóm tắt' },
  description: { en: 'The hour of the day, in UTC, when the digest is made.' },
  group: 'crm',
});

export const digestSender: SettingDef<string> = defineSetting({
  key: 'crm.digest-sender',
  type: 'string',
  default: 'sales@example.com',
  label: { en: 'Digest sender' },
  scope: 'tenant',
  env: 'CRM_DIGEST_SENDER',
  group: 'crm',
});

export const digestLevel: SettingDef<string> = defineSetting({
  key: 'crm.digest-level',
  type: 'enum',
  values: ['short', 'full'],
  default: 'short',
  label: { en: 'Digest detail' },
  group: 'crm',
});

export const apiToken: SettingDef<string> = defineSetting({
  key: 'crm.api-token',
  type: 'string',
  default: '',
  secret: true,
  label: { en: 'Partner API token' },
  group: 'crm',
});
```

```ts title="apps/server/src/modules/crm/services/digest.ts"
import type { SettingReader } from '@bieberkit/core';
import { digestHour, digestSender } from '../settings/digest.ts';

export interface DigestPlanner {
  /** The sender and the hour that apply to the tenant of the request. */
  plan(): Promise<{ hour: number; sender: string }>;
}

export function createDigestPlanner(settings: SettingReader): DigestPlanner {
  return {
    plan: async () => ({ hour: await settings.read(digestHour), sender: await settings.read(digestSender) }),
  };
}
```

```ts title="apps/server/src/modules/crm/module.ts"
import { defineModule } from '@bieberkit/core';
import type { ModuleDef } from '@bieberkit/core';
import { apiToken, digestHour, digestLevel, digestSender } from './settings/digest.ts';

const definition: ModuleDef = defineModule({
  name: 'crm',
  settings: [digestHour, digestSender, digestLevel, apiToken],
});

export default definition;
```

## The types

| `type`      | Extra options                                                                                | The value               |
| ----------- | -------------------------------------------------------------------------------------------- | ----------------------- |
| `'string'`  |                                                                                              | text                    |
| `'number'`  | `min?`, `max?` (with either the value is a whole number)                                     | number                  |
| `'boolean'` |                                                                                              | true or false           |
| `'enum'`    | `values: [...]` (the default is one of them)                                                 | one of the strings      |
| `'json'`    | `parser` (an object with `parse(input)`, a Zod schema fits), `default`, `values?` for a list | what the parser returns |

## The options

| Option                 | Effect                                                                                                                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `key`                  | Dotted, lower case, starting with the module (or the short name of a plugin and a dot: `PLG_PREFIX_SETTING`)                             |
| `label`, `description` | `{ en: '...', vi?: '...' }`: English is required                                                                                         |
| `group`                | Where the admin shows it (`general`, `security`, or your module)                                                                         |
| `scope: 'tenant'`      | One value per tenant; a read falls back to the global value, then the default                                                            |
| `public: true`         | Served without a session by `GET /api/v1/settings/public` (a name, a logo). Never with `secret`                                          |
| `secret: true`         | Encrypted at rest, never returned, never in audit data                                                                                   |
| `env: 'KEY'`           | While nobody has stored a value, the variable of the server gives it. A reset goes back to it                                            |
| `guard(value, actor)`  | Answers `true` when the value would lock the actor out (`actor.ip`, `actor.mfa`); the write is then refused with `SETTINGS_SELF_LOCKOUT` |

## Reading

`await services.settingReader.read(def)` (a global value or that of the tenant of the request) or `read(def, { tenantId })`. It works with or without the settings plugin. A value that was stored and no longer fits the declaration (after you narrowed the bounds) is `CORE_SETTING_VALUE`. Read at the point of use, not at boot: an administrator may change it any time. Do not cache it for long.

## Rules

- A setting is not a feature flag per user; it is global or per tenant.
- Changing a `default` changes the value of every project that never stored one. Treat a shipped key as a contract.
- A secret setting is for a value an administrator types into the admin (a partner token). A value the operator sets at deploy is an environment variable.

## More rules and codes

- A new setting key or env key of a plugin is part of its public contract: do not rename one that shipped.

| Code                    | Fix                                                                 |
| ----------------------- | ------------------------------------------------------------------- |
| `SETTINGS_SELF_LOCKOUT` | A `guard` refused a value that would lock the actor out             |
| `PLG_PREFIX_SETTING`    | A plugin's setting key does not start with its short name and a dot |
