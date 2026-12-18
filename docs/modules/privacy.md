<!--
  BieberKit

  @file        docs/modules/privacy.md
  @description Module spec of the privacy plugin beyond consent: the inventory in check, the read audit, retention, anonymizing and data subject requests (PDP-01 to PDP-06).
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

# @bieberkit/plugin-privacy

- Package: `@bieberkit/plugin-privacy` (with additions to `@bieberkit/data`, `@bieberkit/http` and `@bieberkit/cli`)
- Layer: plugin; the additions are in the contracts layer and the tools layer
- Spec sections: 17.6 (PDP-01 to PDP-06), AUD-09, IO-05
- Status: Draft. ADR 0064 (Proposed). The inventory, the read audit, `retention`, `anonymizeRecord`, the retention job and the requests are built; the admin screen of the requests is not.

## Purpose

Makes the personal data of a project visible and bounded: an inventory of every `pii` field, an audit of who read it, a limit on how long it is kept, and a record of what a person asked about their data. It does not decide who may see a record (that is the authorizer) and it does not edit the audit log.

## Public API

```ts
defineEntity({ ..., retention: { after: '24 months', from?: 'updatedAt', action: 'anonymize' | 'delete' }, subjectField?: 'email' })
anonymizeRecord(em, entity, row): boolean                  // @bieberkit/data/orm; false when the row was anonymized before
subjectWhere(entity, subject): condition                   // @bieberkit/data/orm
retentionOf(entity), describeRetention(rule), cutoffOf(rule, now)   // @bieberkit/data/schema
bieberkit check privacy [--json]                           // the inventory, and BK_PII_NO_RETENTION
plugin options: ['@bieberkit/plugin-privacy', { requireRetention?: boolean }]
jobs: privacy.retention (every day at 02:23), privacy.request.access
routes: GET/POST /api/v1/privacy/requests, GET .../:id, POST .../:id/actions/start | complete | reject
permissions: privacy.requests.read, privacy.requests.manage
setting: privacy.request.due-days (30)
services: privacyRequests, privacyRetention; the container service `entities`
```

## Behavior

1. **PDP-01** `bieberkit check privacy` prints each `pii` field with entity, field, key, whether it is encrypted and its retention rule, in the order of `piiFields`. `--json` gives them as `data.reports.privacy`. A rule of `check` may give such a report (`Rule.report`), and it never changes the exit code. With `privacy.requireRetention` a field with no rule is `BK_PII_NO_RETENTION` (S6b, because it needs `retention`).
2. **PDP-05** A list or a get that returns a `pii` value writes one `<entity>.pii.read` row for the request and the entity: field names, count, the first 100 ids, no value. A caller who may not read the field writes none, and neither does an answer with no such value. The row is written in its own transaction before the answer is sent, and a read that cannot be written down is not answered. A service or a job that reads has no request and writes none.
3. **PDP-04** An entity may declare `retention`. The job `privacy.retention` anonymizes or deletes rows whose `from` is older than `after`, in every tenant, in batches of 200, and skips a row under a legal hold (a hold that names the record, or the entity and no record). A row that was anonymized has `anonymized_at` and is skipped, so a second run changes nothing. `privacy.Request` is itself anonymized five years after it was made.
4. **PDP-03** A request has a kind, a subject, a status that moves only open, in progress, completed or rejected (`start`, `complete`, `reject` with a note), and a due date. Access writes a JSON file with the fields that the officer may read, from every entity that names a `subjectField`, and completes itself; the answer lists the entities left out (`unmatched`, `unreadable`). Deletion anonymizes the matched rows when it is completed, in the same transaction, spares a record under a legal hold (`held`) and keeps the audit. Correction changes no data.
5. **PDP-06** Audit entries hold `[redacted]` for `pii` values (unchanged). A deletion needs no edit of old rows.
6. **Tenants (DATA-09)** A request, a retention batch and an access export read the rows of one tenant.

## Errors

| Code                        | Status | Fix                                                                    |
| --------------------------- | ------ | ---------------------------------------------------------------------- |
| `DATA_ENTITY_INVALID`       | 500    | A `retention` or `subjectField` that names a field that does not fit.  |
| `PRIVACY_REQUEST_STATE`     | 409    | Move a request along open, in progress, then completed or rejected.    |
| `PRIVACY_REQUEST_NOT_FOUND` | 404    | Check the id of the request.                                           |
| `BK_PII_NO_RETENTION`       | check  | Add `retention` to the entity, or turn `privacy.requireRetention` off. |

## Configuration

`privacy.requireRetention` in `bieberkit.config.ts` (default false). The setting `privacy.request.due-days` (default 30).

## Tests

Per requirement and on three dialects where the database is involved: the inventory order and exit code (cli); one read row for a list of 100 and none for a caller without the field (http); retention with a fake clock, a hold and a second run (plugin); request states, the access export and a deletion that keeps the audit (plugin).

## Open questions

- How a project names the subject of an entity that has no email.
- Whether consent withdrawal should open a deletion request by itself.
