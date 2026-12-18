<!--
  BieberKit

  @file        docs/adr/0064-privacy-retention-and-requests.md
  @description Decision record: retention on entities, data subject requests, the inventory in check, the read audit of pii fields, and why the audit keeps [redacted] instead of a per-person key (PDP-01, PDP-03 to PDP-06).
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

# 0064. Privacy: retention, data subject requests, the inventory and the audit of reads

- Status: Proposed
- Date: 2026-12-18
- Deciders: Bieber Kieu
- Requirements: PDP-01, PDP-03, PDP-04, PDP-05, PDP-06, AUD-09, IO-05, SEC-08, SEC-09, P1, P9

## Context

The spec asks for five things that the code does not do yet. `bieberkit check` should produce a data inventory of every `pii` field with its entity and retention rule (PDP-01). Data subject requests should be tracked with due dates, an access export and a deletion that anonymizes and keeps the audit trail (PDP-03). An entity may declare `retention`, and a job anonymizes or deletes expired rows (PDP-04). Access to `pii` fields is audit-logged (PDP-05). Audit diffs hold `pii` values encrypted under a per-person key that a deletion destroys (PDP-06).

What exists: `.pii()`, `piiFields` (the inventory as a function), `redactPii`, `recordAudit({ piiOf })` that writes `[redacted]`, the consent plugin (PDP-02), the audit-log plugin with its export and legal holds (AUD-03, AUD-09), and the transfer rules of ownership and field permissions (IO-05).

The maintainer chose on 2026-12-18: keep `[redacted]` in the audit and change PDP-06; the shape `retention: { after, from, action }`; and one audit row for each request and entity for the read audit.

## Options

| Option                              | For                                                                                                   | Against                                                                                                        |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| A. `retention` on `defineEntity`    | The rule sits next to the field it protects, the inventory and `_meta` can show it, one job reads it. | A new public key of `defineEntity` (and `subjectField`), an area that the maintainer designs.                  |
| B. A project setting by entity name | No change to `defineEntity`.                                                                          | The entity does not say it, so the inventory cannot print the rule beside the field; a rename breaks the rule. |
| C. Per-person key for the audit     | Audit keeps values, a breach investigation reads them, a deletion destroys the key.                   | A key table, a person id on every entity, a migration of stored rows. The privacy goal is met without it.      |

## Decision

Option A for retention, and `[redacted]` stays in the audit (Option C is rejected).

**Retention.** `retention: { after: '24 months', from?: 'updatedAt', action: 'anonymize' | 'delete' }` on `defineEntity`. `after` is `<n> days`, `<n> months` or `<n> years`. `from` is a date field of the entity and defaults to `updatedAt`. A declaration that names no such field, or that holds a `pii` kind with no safe placeholder, is `DATA_ENTITY_INVALID` at boot.

**Anonymize.** One function, `anonymizeRecord`, sets each `pii` field to `null` when the field is optional, and else to a placeholder by kind (`[removed]` for text, `removed+<id>@invalid` for an email, so a unique value stays unique). The row, its id and its audit entries stay. It writes `<entity>.anonymized` with the names of the fields and no values. Retention and a deletion request both call it.

**Job.** `privacy.retention` runs daily from the `schedules` contribution of `plugins/privacy`. For each entity with `retention`, in each tenant, it takes expired rows in batches of 200, skips a row under an audit hold (AUD-09), and applies the action in one transaction for the batch.

**Requests.** The entity `PrivacyRequest` (`kind` access, correction or deletion; `subject`; `status` open, in progress, completed or rejected; `dueAt` 30 days after creation; `completedAt`; `note`) with routes and the permissions `privacy.requests.read` and `.manage`. An entity names how its rows are found by a person with `subjectField: 'email'` (the same second public key of `defineEntity`). Access writes a JSON file with the rules of IO-05 and links it to the request. Deletion calls `anonymizeRecord`. Correction is only tracked. Entities with no `subjectField` are left out and listed in the answer, so the gap is visible.

**Inventory.** A rule `privacy` of `bieberkit check` prints each `pii` field (entity, field, key, encrypted, rule) in the order of `piiFields`, and `--json` gives the same as an array. With `privacy.requireRetention: true` in the project config, a `pii` field with no rule is the error `BK_PII_NO_RETENTION`; without it, a warning.

**Read audit.** A list or a get of an entity with a `pii` field that the caller may read, and that the answer holds, writes one row `<entity>.pii.read` with the field names, the count and the first 100 ids, and never a value. A service or a job that reads has no request and writes none.

**PDP-06.** The requirement becomes: values of `pii` fields are replaced by `[redacted]` before an audit entry is written, so a deletion needs no edit of old rows.

## Details that the tests of S6b fix

These follow from the decision above. They are listed so that the maintainer can reject one before the code exists.

- **A mark of anonymization.** An entity with `retention` gets a column `anonymized_at` (like `deleted_at` for `softDelete`). `anonymizeRecord` sets it, and the job and a deletion skip a row that has it. Without it a row counted from `createdAt` would be taken up on every run, and one counted from `updatedAt` again after each period. It is not an API field.
- **The entities, as a service.** The job and the access export need the definitions of the entities of the project, and no service gives them. The server registers `entities: readonly EntityDef<string>[]`, declared in `@bieberkit/data` like `database`. The test app registers it too.
- **`requireRetention` is an option of the plugin**, `['@bieberkit/plugin-privacy', { requireRetention: true }]`, and not a section of the config of the project, so `@bieberkit/core` gains nothing. The rule of `check` reads the options of that entry.
- **Holds.** A row is held when a hold that is not released names its record, or names its entity (and has no record), in its tenant or in no tenant. A hold that names only an actor does not cover a record. A deletion request spares a held record and lists its id in `held`.
- **The request.** The entity is `privacy.Request` (table `bk_privacy_requests`, routes below `/api/v1/privacy/requests`). `status` is a state field: `start` (open to in progress), `complete` (in progress to completed), `reject` (open or in progress to rejected, with a required `note`). The transitions are the routes `POST .../:id/actions/<name>`, and a wrong move is `PRIVACY_REQUEST_STATE` (409). `dueAt` is the creation time plus the setting `privacy.request.due-days` (default 30).
- **Who does what.** Making an access request starts the job `privacy.request.access`: it writes the file and completes the request, and the request holds `file` (a signed URL) and `unmatched` (the entities that have a `pii` field and no `subjectField`). The fields in the file are those that the officer who made the request may read, worked out when the request is made. A deletion request changes nothing until its `complete`, which anonymizes the matched rows in one transaction. A correction request changes no data.
- **Subject match.** `subjectField` must be a `pii` field of the kind string or email. An email matches without regard to case. The match is inside the tenant of the request.

## Consequences

- `@bieberkit/data` gains two keys of `defineEntity` (`retention`, `subjectField`) and `anonymizeRecord`: the API report changes and a changeset is needed.
- A list that returns `pii` fields writes one more row. A project that does not want it has no `pii` field in that entity's answer.
- A breach investigation reads who read or changed which fields, and when, and not the old values. That is the cost of not having a key store.
- A `delete` retention on an entity that others point to follows the delete rules of relations: it is refused at boot when a relation would break.
- No new runtime dependency.

## Spec changes

- PDP-01, PDP-03, PDP-04 and PDP-05: the inventory output, the request model, the `retention` key and the read audit as above.
- PDP-06: the text above.
- Section 8: `retention` and `subjectField` in the entity reference.

## Follow-ups

- An admin screen for requests (slice S6b, after the engine).
- A per-person key, if a project needs the old values in an investigation: a new ADR that supersedes this part.
- Consent withdrawal that starts a deletion.
