---
'@bieberkit/data': minor
'@bieberkit/server': minor
'@bieberkit/testing': minor
'@bieberkit/plugin-privacy': minor
'bieberkit': minor
---

<!--
  BieberKit

  @file        .changeset/privacy-retention-and-requests.md
  @description Records the retention rules, the anonymization of rows and the data subject requests.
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

`defineEntity` takes `retention: { after, from, action }` (anonymize or delete the rows older than a period, PDP-04) and `subjectField` (the `pii` field that names the person of a row, PDP-03). An entity that anonymizes gets a column `anonymized_at`, so a project that adds `retention` with `anonymize`, or `subjectField`, to an existing entity needs a migration for it. `@bieberkit/data/orm` gives `anonymizeRecord` and `subjectWhere`, `@bieberkit/data/schema` gives `retentionOf`, `describeRetention` and `cutoffOf`, and the container has a service `entities`. `@bieberkit/plugin-privacy` adds the job `privacy.retention` (every day at 02:23), the entity `privacy.Request` with the routes below `/api/v1/privacy/requests` (make, start, complete, reject; an access request writes a JSON file of the rows of the person, a deletion anonymizes them when it is completed and spares a record under a legal hold), the permissions `privacy.requests.read` and `privacy.requests.manage` and the setting `privacy.request.due-days`. `bieberkit check` prints the rule of each entity in the inventory and reports `BK_PII_NO_RETENTION` for a `pii` field whose entity has none: a warning, or an error with `requireRetention: true` in the options of the privacy plugin. The plugin has an admin screen at `/privacy-requests` (list with due dates and overdue marks, new request, start, complete, reject with a reason, and the details with the file and what the answer left out), in English, Vietnamese and Chinese.
