---
name: bieberkit-settings-and-config
description: Configure a BieberKit project: environment variables and secrets, bieberkit.config.ts, and settings that an administrator edits in the admin (SMTP, limits, branding). Use when asked to add a config value, an API key, a feature flag, a setting, an environment variable, or when env:check or boot fails on CFG_*.
---

<!--
  BieberKit

  @file        skills/bieberkit-settings-and-config/SKILL.md
  @description Skill that adds environment keys, project configuration and settings that an administrator can change to a generated project.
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

# Configuration, environment and settings

Three places, three owners. Pick by who changes the value and when.

| Value                                                                                        | Where                                        | Who changes it                 |
| -------------------------------------------------------------------------------------------- | -------------------------------------------- | ------------------------------ |
| A secret or a value that differs per environment (database URL, API keys, ports)             | An environment variable, declared with `env` | The operator, at deploy        |
| What the project is (name, plugins, languages, tenancy mode)                                 | `bieberkit.config.ts`                        | A developer, in git            |
| A value an administrator tunes while the app runs (a limit, a sender name, a feature switch) | A **setting**, declared with `defineSetting` | An administrator, in the admin |

## Steps: an environment variable

1. Declare it where it belongs: in a plugin, `definePlugin({ env: { SEO_SITEMAP_CRON: env.string().default('0 3 * * *').describe('...') } })`. The key starts with the short name of the plugin in upper case (`SEO_`). The keys of core are fixed ([the keys](references/environment.md)). A module of the project that needs a key of its own is a plugin: `bieberkit make:plugin`.
2. Mark a secret with `.secret()`: it is redacted in logs, errors and `bieberkit env:check`, and never printed in `.env.example`.
3. Read it from `services.config` (core keys) or `services.pluginEnv` (plugin keys), never `process.env` (`BK_ENV_ACCESS`). `bieberkit.config.ts` may not read it either.
4. `bieberkit env:check` reports every problem of `.env` and the environment at once; `bieberkit env:example --write` regenerates `.env.example`. Real variables win over `.env`; never commit `.env`.

## Steps: a setting

1. Declare it in `settings/<name>.ts` with `defineSetting({ key, type, default, label, ... })` ([the settings](references/settings.md)). The key is dotted and lower case, starting with the module (`crm.digest-hour`). Give `label` in English at least.
2. List it in the module: `defineModule({ ..., settings: [digestHour] })`.
3. Read it in a service: `await services.settingReader.read(digestHour)` is typed by the declaration. A tenant setting (`scope: 'tenant'`) reads the value of the tenant of the request.
4. With the `settings` plugin installed an administrator edits it in the admin; without it the default (or the variable named by `env`) holds.

## Rules

- A setting is **not** a place for a secret unless it is `secret: true` (encrypted at rest, never returned).
- Never put a secret or an environment-specific value in `bieberkit.config.ts` (CFG-08).
- Production refuses unsafe values at boot (`CFG_UNSAFE_PRODUCTION`): a short `APP_KEY`, `QUEUE_DRIVER=sync`, local storage or file cache without `APP_SINGLE_NODE=true`. Fix the value, do not disable the check.
- Change `bieberkit.config.ts` only with its type: `const config: ProjectConfigInput = defineConfig({...})`, and keep `export default config`.

## Common errors

| Code                                      | Fix                                                                                        |
| ----------------------------------------- | ------------------------------------------------------------------------------------------ |
| `CFG_ENV_MISSING`, `CFG_ENV_INVALID`      | A key is missing or its value does not fit. `bieberkit env:check` lists every one together |
| `CFG_CONFIG_INVALID`, `CFG_CONFIG_SECRET` | `bieberkit.config.ts` has a bad key, or holds a secret                                     |
| `CFG_UNSAFE_PRODUCTION`                   | A production boot with an unsafe value: fix the value                                      |
| `CFG_ENV_PREFIX`                          | A plugin key does not start with the short name of the plugin in upper case                |
| `BK_ENV_ACCESS`                           | A file reads `process.env`. Read `services.config`                                         |
| `CORE_SETTING_VALUE`                      | A value does not fit the setting: its type, bounds or allowed values                       |

## References

- [The environment](references/environment.md): the core keys, how plugin keys are declared and read, production rules, `.env` files.
- [Settings](references/settings.md): `defineSetting` for each type, scopes, `env` fallback, secrets and a compiled example.
- [bieberkit.config.ts](references/project-config.md): every key of the project configuration.

Docs: `node_modules/@bieberkit/core/docs/core.md` (the environment, `defineSetting`), `node_modules/bieberkit/docs/cli.md` (`env:check`, `env:example`).
