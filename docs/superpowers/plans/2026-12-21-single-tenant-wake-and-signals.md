<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-21-single-tenant-wake-and-signals.md
  @description Implementation plan of the fix for workflow waits and record signals that never arrive in a single project (CFG-11, WF-04, RT-01).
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

# Single tenant: waits and signals implementation plan

- Status: Done on 2026-12-21

> **For agentic workers:** Use `superpowers:executing-plans` inline. Do not make worktrees. Stage files by name. Do not merge.

**Goal:** In a `single` project a run that waits for an event resumes, and a write reaches the stream of a person who may read the entity.

**Architecture:** ADR 0041 stays as it is: the default tenant is that of the data, and roles, settings and the outbox see no tenant. The two readers that mix them up are fixed.

**Tech stack:** no new dependency.

## Tasks

1. Failing tests: a booted `single` project with seeded roles (`packages/server/src/tenancy.test.ts`), and the hub (`packages/http/src/realtime.test.ts`). Stop for the maintainer.
2. `engine.wake`: an event with no tenant is of the tenant of the process. Docs (`docs/modules/workflows.md`), changeset.
3. `createRealtimeHub`: a stream asks the rights in the tenant that its request named, and gets the signals of that tenant or the default one. Docs (`docs/modules/realtime.md`, `docs/modules/http.md`), changeset.
4. `pnpm gate` with the queue Valkey.
