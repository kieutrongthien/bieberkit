<!--
  BieberKit

  @file        skills/bieberkit-debug/references/codes.md
  @description Reference of the error codes of a BieberKit project, by prefix, with their meaning and fix.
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

# The codes

A code is stable: it is safe to branch on it in code and in tests, and to search for it in the docs. The text of a message is not.

## Where a code appears

| Where              | Shape                                                                                                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| HTTP answer        | `application/problem+json`: `{ type: "urn:bieberkit:error:<CODE>", title, status, detail, code, traceId, instance, fix? }`. `fix` is left out when `APP_ENV=production`. A validation failure also has `errors: [{ path, code, message }]` |
| CLI, text          | `error[<CODE>]: message` on stderr, then `fix:`                                                                                                                                                                                            |
| CLI, `--json`      | `{ ok: false, command, error: { code, message, fix, docs, exit } }`                                                                                                                                                                        |
| A thrown `BkError` | `error.code`, `error.status`, `error.fix`                                                                                                                                                                                                  |

## Prefixes

| Prefix                | From                           | Meaning                                                                                       |
| --------------------- | ------------------------------ | --------------------------------------------------------------------------------------------- |
| `BK_`                 | the CLI and the server process | A command used wrongly, a project that cannot load, a check violation, a dev start that stops |
| `CFG_`                | core                           | The environment or `bieberkit.config.ts` is wrong                                             |
| `CORE_`               | core                           | The container, the settings, the lifecycle                                                    |
| `PLG_`, `MOD_`        | core                           | A plugin graph, a manifest, a module name                                                     |
| `DATA_`               | data                           | A field, an entity, a query, a migration, a transition, a tenant                              |
| `HTTP_`               | http                           | Validation, a precondition, CSRF, a body, a limit, a conflict                                 |
| `AUTH_`, `AUTHZ_`     | auth                           | Sign in, roles; permission and field refusals                                                 |
| `QUEUE_`, `WORKFLOW_` | queue, workflows               | Jobs, subscriptions, runs                                                                     |
| `TEST_`               | testing                        | A test setup problem                                                                          |
| `<PLUGIN>_`           | a plugin                       | `NOTIFICATIONS_`, `MEDIA_`, `USERS_`, `SETTINGS_`, ...                                        |

## The codes you will meet

| Code                                        | Status | Meaning and fix                                                             |
| ------------------------------------------- | ------ | --------------------------------------------------------------------------- |
| `HTTP_VALIDATION_FAILED`                    | 400    | The input does not match the schema: read `errors`                          |
| `HTTP_UNAUTHENTICATED`                      | 401    | Sign in                                                                     |
| `HTTP_FORBIDDEN`, `AUTHZ_DENIED`            | 403    | The caller lacks the permission, or the data is outside the scope           |
| `AUTHZ_FIELD_FORBIDDEN`                     | 403    | A field in the body needs another permission                                |
| `HTTP_CSRF_FAILED`                          | 403    | A cross-origin write without `X-CSRF-Token` (`GET /api/v1/csrf`)            |
| `HTTP_NOT_FOUND`, `DATA_RECORD_NOT_FOUND`   | 404    | No such route, or the row is missing or not visible to this caller          |
| `HTTP_CONFLICT`                             | 409    | A unique value exists, or a foreign key is in use                           |
| `DATA_TRANSITION_NOT_ALLOWED`               | 409    | The record is not in a state this transition starts from                    |
| `DATA_VERSION_STALE`                        | 412    | `If-Match` is old: reload the row (the problem has `current`)               |
| `HTTP_PRECONDITION_REQUIRED`                | 428    | Send `If-Match`                                                             |
| `HTTP_IDEMPOTENCY_KEY_REUSED`               | 422    | One `Idempotency-Key` with two bodies                                       |
| `DATA_TRANSITION_INPUT_INVALID`             | 422    | The input of a transition does not fit its schema                           |
| `HTTP_TOO_MANY_REQUESTS`                    | 429    | Wait for `Retry-After`                                                      |
| `HTTP_INTERNAL`                             | 500    | A bug. The `traceId` finds the cause in the logs                            |
| `DATA_FIELD_INVALID`, `DATA_ENTITY_INVALID` | 500    | A definition is wrong: the message names the field                          |
| `DATA_STATE_DIRECT_WRITE`                   | 500    | A state was written directly: use a transition                              |
| `DATA_TENANT_REQUIRED`                      | 400    | Tenant code ran with no tenant: run it in a request, or `runAsTenant`       |
| `DATA_FIELD_NOT_INDEXED`                    | 400    | Filter or sort on a field with no `.index()`                                |
| `DATA_CURSOR_INVALID`                       | 400    | A cursor from another sort or a forged one                                  |
| `DATA_OUTBOX_INVALID`                       | 500    | An event has a blank name, a bad version or a payload that is not JSON      |
| `DATA_MIGRATION_OBJECT_EXISTS`              | 409    | A migration makes what is already there                                     |
| `DATA_MIGRATION_DESTRUCTIVE`                | 409    | A pending migration drops or narrows: split it or `--allow-destructive`     |
| `DATA_ENCRYPTION_KEY_MISSING`, `_INVALID`   | 500    | `APP_KEY` is absent, or shorter than 32 bytes                               |
| `CFG_ENV_MISSING`, `CFG_ENV_INVALID`        |        | A key is missing or invalid: `bieberkit env:check`                          |
| `CFG_UNSAFE_PRODUCTION`                     |        | An unsafe value in production: fix the value                                |
| `CORE_SETTING_VALUE`                        |        | A setting value does not fit its declaration                                |
| `QUEUE_INPUT_INVALID`                       | 400    | A job input does not fit its schema; nothing was stored                     |
| `QUEUE_JOB_NOT_DEAD`                        | 409    | `retry` and `discard` act on dead jobs only                                 |
| `WORKFLOW_RUN_STATE`                        | 409    | Retry a failed run only; cancel a running or waiting one only               |
| `PLG_CONTRACT_SAME_DEPLOY`                  | 409    | A contract step waits for the next deploy: not an error to fix              |
| `BK_DEV_MIGRATION_PENDING`                  |        | `bieberkit migrate:make <name>`                                             |
| `BK_PROJECT_NOT_FOUND`                      |        | Run from the project, or pass `--cwd`                                       |
| `BK_USAGE_*`                                | exit 2 | A command or a flag was used wrongly: the error names the nearest valid one |

If a code is not here, search for it: `grep -rn "THE_CODE" node_modules/@bieberkit/*/docs`. The module spec of the package that owns the prefix has an "Errors" table with its fix.
