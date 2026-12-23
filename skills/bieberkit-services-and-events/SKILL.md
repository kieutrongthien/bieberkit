---
name: bieberkit-services-and-events
description: Write business logic in a BieberKit project: a service that opens one transaction, writes an audit entry and an outbox event, throws errors with codes, and lets other modules react. Use when asked for business rules, a transaction, "send an email after saving", an event, a webhook trigger, or when check reports BK_TX_EXTERNAL_CALL.
---

<!--
  BieberKit

  @file        skills/bieberkit-services-and-events/SKILL.md
  @description Skill that writes a service with a transaction, an audit entry and outbox events in a generated project.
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

# Services, transactions and events

Routes, actions, jobs and subscribers call a service. A service never calls them. Only a service opens a transaction, and nothing external runs inside one.

## Steps

1. **Write the service** in `services/<name>.ts` of the module as a factory over what it needs: `createDealService(db)`. Declare its type in `ServiceRegistry` so that `ctx.services.deals` is typed ([the example](references/service.md)).
2. **Register it** in `module.ts`: `services: { deals: { scope: 'singleton', deps: ['database'], create: (s) => createDealService(s.database) } }`. `deps` lists every service the factory reads; the container refuses any other (`CORE_SERVICE_*`).
3. **Open one transaction per operation** with `runInTransaction(db, async (em) => { ... })` from `@bieberkit/data/orm`. Read and change rows with `em` (`em.findOne(classOf(em, Deal.name), { id })`, see the example), then `await em.flush()`. A throw rolls everything back.
4. **Record what happened** in the same transaction: `emitEvent(em, { name: 'crm.deal.won', payload, record })` for the outbox, and `recordAudit(em, { action, entity, recordId, data })` for the audit log. Both only add to the unit of work; the flush writes them with the data.
5. **Do the external work after the commit.** A job subscribed to the event sends the mail, calls the webhook, updates search ([the outbox](references/outbox.md), `bieberkit-add-job`). Never call `fetch`, `mail.send` or `queue.dispatch` inside the transaction: `bieberkit check transactions` reports `BK_TX_EXTERNAL_CALL`.
6. **Throw with a code**: `throw new HttpError('CRM_DEAL_LOCKED', 409, 'The deal is locked.', 'Unlock it, then try again.')` (`HttpError` is a `BkError` that answers as problem+json). Code, status, message, fix: all four. Never throw a string.
7. **Call it** from a route (`ctx.services.deals.win(id)`), from an action, or from a job. Test it through its route or the test app (`bieberkit-write-tests`).

## Rules

- Read configuration from `services.config` and `services.settingReader`, never `process.env`.
- A service is idempotent when a retry can reach it: use an `idempotencyKey` in `emitEvent` for what must happen once, and `Idempotency-Key` on the route (`idempotent: true`).
- Events are named `<module>.<resource>.<verb>`, lower case: `crm.deal.won`. The entity routes already emit `<module>.<resource>.created|updated|deleted` and one per transition.
- Another module's data is reached through what its `index` publishes (a service or an event), never its files or its tables.
- Raw SQL: use the Kysely of the request (`requestKysely`), never string-built SQL (`BK_SQL_STRING_BUILT`).

## Common errors

| Code                       | Fix                                                                             |
| -------------------------- | ------------------------------------------------------------------------------- |
| `BK_TX_EXTERNAL_CALL`      | Move the call to a job and emit an outbox event                                 |
| `DATA_VERSION_STALE` (412) | The row changed since the client read it. Reload and retry                      |
| `DATA_TENANT_REQUIRED`     | The code ran with no tenant. Run it in a request, or `runAsTenant(id, fn)`      |
| `CORE_SERVICE_*`           | A service is missing, unregistered or reads a service it did not list in `deps` |

## References

- [A service, a route and a module](references/service.md): a complete example that compiles.
- [The outbox and events](references/outbox.md): how an event travels, subscriptions, exactly-once, ordering and tests.

Docs: `node_modules/@bieberkit/core/docs/core.md` (container, lifecycle), `node_modules/@bieberkit/data/docs/data.md` (sections "Slice 6: outbox and audit log", "Slice 7: state machines and sequences").
