<!--
  BieberKit

  @file        skills/bieberkit-settings-and-config/references/environment.md
  @description Reference of the environment of a project: the core keys, plugin keys, secrets and the production rules.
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

# The environment

All runtime configuration comes from environment variables, validated once at boot against the merged schema of core and the plugins. The process exits with every problem listed if a key is missing or invalid (`CFG_ENV_MISSING`, `CFG_ENV_INVALID`).

## Rules

- **Real variables beat `.env`.** In production `.env` is optional: the orchestrator or a secret manager sets the variables.
- **Only core reads the process environment**, in `packages/core/src/config/`. Application code reads `services.config` (the validated core keys), `services.pluginEnv` (the keys of plugins, by name) or `services.settingReader`.
- `.env` (development values and fresh secrets) is never committed; `.env.example` is generated from the schema (`bieberkit env:example --write`) and committed. A secret never shows its value there.

## The core keys

| Key                                                                                                        | Values                                | Default                            | Notes                                                                                                     |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `APP_NAME`                                                                                                 | string                                | project name                       |                                                                                                           |
| `APP_ENV`                                                                                                  | `development`, `test`, `production`   | `development`                      |                                                                                                           |
| `APP_URL`                                                                                                  | URL                                   | `http://localhost:3000`            | Links, CORS, cookies                                                                                      |
| `ADMIN_URL`                                                                                                | URL                                   | `APP_URL` + `/admin`               | A path of the app, or a host of its own. Never `/api`, `/health`, `/metrics`                              |
| `APP_PORT`, `APP_HOST`                                                                                     | integer, address                      | `3000`, unset                      | Unset host: this machine only in `dev`, every address elsewhere                                           |
| `APP_KEY`                                                                                                  | 32+ random bytes, base64              | generated                          | **Secret.** Encryption and signing. `APP_KEY_PREVIOUS` keeps the old key for decryption during a rotation |
| `AUTH_SECRET`                                                                                              | 32+ random bytes                      | generated                          | **Secret.** Session signing                                                                               |
| `LOG_LEVEL`                                                                                                | `fatal` ... `trace`                   | `info`                             |                                                                                                           |
| `TRUST_PROXY`                                                                                              | boolean or hop count                  | `false`                            | Required behind a load balancer, else the client address is the proxy's                                   |
| `DB_CONNECTION`                                                                                            | `postgres`, `mysql`, `sqlite`         | from the scaffolder                | The migrations are of this dialect                                                                        |
| `DATABASE_URL`                                                                                             | URL                                   | from the scaffolder                | **Secret.** The application role                                                                          |
| `MIGRATE_DATABASE_URL`                                                                                     | URL                                   | `DATABASE_URL` in development only | **Secret.** The schema-owning role: only the `migrate` role reads it                                      |
| `DATABASE_READ_URLS`                                                                                       | comma separated URLs                  | empty                              | Read replicas                                                                                             |
| `DB_POOL_MAX`                                                                                              | integer                               | `10`                               | Per process                                                                                               |
| `REDIS_URL`                                                                                                | URL                                   | empty                              | **Secret.** Valkey for the queue, sessions, locks (policy `noeviction`)                                   |
| `CACHE_REDIS_URL`                                                                                          | URL                                   | `REDIS_URL` in development only    | **Secret.** A second Valkey with `allkeys-lru` for the cache                                              |
| `QUEUE_DRIVER`                                                                                             | `sync`, `database`, `redis`           | `sync`                             | `sync` is refused in production                                                                           |
| `CACHE_DRIVER`                                                                                             | `memory`, `file`, `database`, `redis` | `file`                             |                                                                                                           |
| `STORAGE_DISK`                                                                                             | `local`, `s3`                         | `local`                            | `local` needs `APP_SINGLE_NODE=true` in production                                                        |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE` |                                       | empty                              | `S3_ENDPOINT` for R2 and MinIO; the two keys are secrets                                                  |
| `MAIL_DRIVER`, `SMTP_URL`, `MAIL_FROM`                                                                     | `log` or `smtp`                       | `log`                              | `SMTP_URL` is a secret                                                                                    |
| `APP_SINGLE_NODE`                                                                                          | boolean                               | `false`                            | Declares a one-server deployment (allows local storage and file cache in production)                      |
| `ERROR_REPORTER_DSN`                                                                                       | URL                                   | empty                              | **Secret.** Sentry, GlitchTip or Bugsink. Nothing is sent when empty                                      |
| `OTEL_EXPORTER_OTLP_ENDPOINT`                                                                              | URL                                   | empty                              | Tracing is off when empty                                                                                 |
| `METRICS_PORT`                                                                                             | integer                               | `9464`                             | Prometheus, on its own port                                                                               |
| `API_DOCS_PUBLIC`                                                                                          | boolean                               | `false`                            | Serves `openapi.json` publicly in production                                                              |
| `TRANSFER_MAX_FILE_MB`, `TRANSFER_MAX_ROWS`, `TRANSFER_RETENTION_HOURS`, `DOCUMENTS_RETENTION_HOURS`       | integers                              | `10`, `50000`, `24`, `24`          | Imports, exports and PDFs                                                                                 |
| `QUEUE_DEAD_RETENTION_DAYS`                                                                                | integer                               | `30`                               | Days that a job that failed for good is kept                                                              |

The authoritative list is in `node_modules/@bieberkit/core/docs/core.md`; `bieberkit env:example` prints it for the plugins you installed.

## A plugin declares its keys

```text
import { definePlugin, env } from '@bieberkit/core';

definePlugin({
  name: 'bieberkit-plugin-seo', version, core: '*', dialects: ['sqlite', 'postgres', 'mysql'],
  env: {
    SEO_SITEMAP_CRON: env.string().default('0 3 * * *').describe('When the sitemap is rebuilt (cron, UTC)'),
    SEO_INDEXNOW_KEY: env.string().optional().secret().describe('The IndexNow key'),
  },
});
```

Builders: `env.string()`, `env.int({ min?, max? })`, `env.boolean()`, `env.enum([...])`, `env.url()`, `env.base64()`, `env.custom(expected, parse)`. Each takes `.default(v)`, `.optional()`, `.secret()`, `.describe(text)`. A key that has no default and is not optional is required. `bieberkit add <plugin>` adds the keys of the plugin to `.env` and `.env.example` and tells you which to fill.

## Production boot refuses (`CFG_UNSAFE_PRODUCTION`, CFG-07)

`APP_KEY` shorter than 32 bytes; `QUEUE_DRIVER=sync`; `STORAGE_DISK=local` or a `memory` or `file` cache without `APP_SINGLE_NODE=true`; and other unsafe combinations. The error names the key. Fix the value.

## Checking

```text
bieberkit env:check               # every problem at once, with the fix; secrets are redacted
bieberkit env:example --check     # exits 3 when .env.example is stale (use it in CI)
bieberkit doctor                  # does the database, Valkey, mail and storage answer
```
