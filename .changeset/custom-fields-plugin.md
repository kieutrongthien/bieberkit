---
'@bieberkit/plugin-custom-fields': minor
'@bieberkit/admin-antd': minor
---

<!--
  BieberKit

  @file        .changeset/custom-fields-plugin.md
  @description Records the new custom-fields plugin and the entity name that the form screen gives to the control of a field.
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

`@bieberkit/plugin-custom-fields` lets an administrator add fields to a kind of record at runtime (MOD-10, CF-01 to CF-07, ADR 0066): a module opts an entity in with `customFields({ entity })` under `extends`, the values are one JSON object in an extension table, and every write is checked against the definitions of the tenant (text, number, date, yes or no, one of a list, needed or not) with a problem at `body.customFields.<key>`. An archived definition keeps the stored values and a purge removes them in batches of 200; `GET /api/v1/custom-fields/:entity/records?filter[key][eq]=v` finds the records whose key equals a value. It adds the admin screen at `/custom-fields`, the control of the widget `custom-fields`, the table `bk_custom_field_definitions` and the permissions `custom-fields.read` and `custom-fields.manage`. `@bieberkit/admin-antd` gives `FieldProps` and the control of a field the new optional `entity`, the name of the entity whose form draws it.
