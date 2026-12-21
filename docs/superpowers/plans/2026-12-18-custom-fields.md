<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-18-custom-fields.md
  @description Implementation plan of the custom-fields plugin: runtime fields stored in one JSON column and checked against definitions of the tenant (MOD-10, CF-01 to CF-07).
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

# Custom fields implementation plan

- Status: Done on 2026-12-18

> **For agentic workers:** Use `superpowers:executing-plans` inline. All workers share the current checkout; do not make worktrees. Stage files by name. Stop after the tests of Task 1 and show them to the maintainer.

**Goal:** An administrator adds a text, number, date, boolean or select field to an entity that opted in, with no code; its value is stored with the record, checked on every write, and findable by equality (MOD-10).

**Architecture:** ADR 0066 and `docs/modules/custom-fields.md`. A plugin `plugins/custom-fields` (`@bieberkit/plugin-custom-fields`). The owner of an entity opts it in with `extends: { 'sales.Invoice': customFields({ entity }) }`, which is a `defineExtension` with one JSON `f.custom` field. An async Zod check reads the definitions of the tenant. The equality filter is a route of the plugin. The admin brings a definitions page and the control of the widget `custom-fields`.

**Tech stack:** MikroORM (JSON column on three dialects), Zod async refinement, `defineExtension`, the plugin admin slots (UI-35), Vitest.

**Spec:** `docs/adr/0066-custom-fields.md` (Proposed), `docs/modules/custom-fields.md`.

## Global constraints

- No change to `defineEntity`, `definePlugin`, `@bieberkit/http` or `@bieberkit/data`; if a task seems to need one, stop and report it (ADR 0066, Option B).
- Nothing external inside a transaction (MOD-16); only services open transactions (MOD-16); `process.env` is not read.
- Throw `BkError` or `HttpError` with a stable code; no `any`; erasable TypeScript only; relative imports keep `.ts`.
- Every file has the header; tests are named `it('CF-0N ...')` and run on three dialects with `describeDialects`.

## Review focus

- A value of the wrong type, an unknown key, a missing required key and a `select` value outside its options: refused with the path `body.customFields.<key>`.
- Another tenant: its definitions, its values and its filter results are invisible.
- An archived definition: its stored values stay, writes refuse the key, the purge removes the key from the records and leaves the other keys.
- A filter by a range, by a key that is not an active definition, or by a value of the wrong type: a stable code, never an empty page.
- A caller who may not read the record gets no value through the filter route.

## Tasks

### Task 1: The tests (stop here)

- [x] `plugins/custom-fields/src/index.test.ts`: CF-01 to CF-06 on three dialects with `createTestApp`; the first case is the equality on a JSON key.
- [x] `plugins/custom-fields/src/extension.test.ts`: the pure part of CF-01 and CF-02 (the shape of `customFields({ entity })`, the key and the options that a definition refuses).
- [x] Run them: they fail because the plugin does not exist. Show them to the maintainer.

### Task 2: The plugin, the extension and the check

- [x] `plugins/custom-fields` from `make:plugin`: `package.json`, `tsconfig.json`, `tsdown.config.ts`, `LICENSE`, `NOTICE`, `README.md`, `src/index.ts`.
- [x] `src/entities/definition.ts` (`custom-fields.Definition`), `src/services/extension.ts` (`customFields`; the layout rule MOD-19 keeps the root for the entry), `src/services/definitions.ts` (read with a 30 second cache, dropped on a change), `src/services/rules.ts` and `bound.ts` (the rules of a value, the holder set at boot; the async Zod check is in `extension.ts`).
- [x] `src/routes/definitions.ts`: list, make, change, archive.

### Task 3: Equality and purge

- [x] `src/routes/records.ts` and `records()` of `src/services/definitions.ts`: the equality on a JSON key, ids intersected with the entity list, the two filter errors.
- [x] `src/jobs/purge.ts` and the route `POST .../:id/purge`; the audit entry `custom-fields.purge`.

### Task 4: Admin

- [x] `src/admin`: the definitions page, the control of the widget `custom-fields`, messages en/vi/zh and their test (the pattern of `plugins/webhooks/src/admin/messages.test.ts`).

### Task 5: Close

- [x] Spec §10.5 and a new §15.11 (CF-01 to CF-07; §10.7 is workflows), the changelog (the spec has no list of first-party plugins); ROADMAP item ticked with evidence; changeset; `pnpm gate`; `pnpm check:api`; plan Status.
