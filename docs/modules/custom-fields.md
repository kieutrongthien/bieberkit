<!--
  BieberKit

  @file        docs/modules/custom-fields.md
  @description Module spec of the custom-fields plugin: fields that an administrator adds to an entity at runtime, stored in one JSON column and checked against definitions of the tenant (MOD-10, CF-01 to CF-07).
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

# Custom fields

- Package: `@bieberkit/plugin-custom-fields` (`plugins/custom-fields`)
- Layer: plugin (first party)
- Spec sections: 10.5 (MOD-10), 15.11 (CF-01 to CF-07), 11 (PLG-06, `extends`), UI-35 (slots), ADR 0066
- Status: Built (CF-01 to CF-07), ADR 0066 (Proposed). Tests pass on SQLite, PostgreSQL and MySQL; the screen and the control are not tested in a browser, and the Vietnamese and Chinese texts need a native reader.

## Purpose

An administrator adds a field (text, number, date, yes or no, one of a list) to a kind of record, in the admin, with no code. The value is stored with the record, travels in its API, export, import and documents, and is checked on every write. The plugin does not add a column to the table of the entity, does not add a field that is a relation, money or a file, and does not make the entity list filterable by it.

## Public API

```ts
import { customFields } from '@bieberkit/plugin-custom-fields';

// in the module that declares sales.Invoice
defineModule({ name: 'sales', extends: { 'sales.Invoice': customFields({ entity: 'sales.Invoice' }) } });
```

`customFields({ entity, read?, update? })` returns an `ExtensionDef` (`defineExtension`) with the table `cf_<module>_<entity>` in snake case, such as `cf_sales_invoice` (at most 40 characters) and one optional field, `customFields`: an object whose keys are definitions of the tenant. `read` and `update` are permissions that the field asks for, as `permissions.fields` of an extension does (AUTHZ-02). The plugin default-exports `PluginDef` with the permissions `custom-fields.read` and `custom-fields.manage`, the entity `custom-fields.Definition`, the routes below, the job `custom-fields.purge` and the service `customFields` (`list`, `create`, `update`, `archive`, `requestPurge`, `runPurge`, `problems`, `optedIn`, `records`; `ctx.services.customFields` in a route). The pure rules (`problemsOf`, `fits`, `filterValue`, `isDate`) are exported too.

## HTTP

| Route                                                                  | Who                               | Answer                                                                                                                                                                         |
| ---------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/v1/custom-fields/definitions?entity=`                        | `custom-fields.read`              | the active definitions of the entity in the tenant, by position; `includeArchived=true` with `custom-fields.manage` adds the archived ones, marked `archived`                  |
| `POST /api/v1/custom-fields/definitions`, `PATCH` and `DELETE .../:id` | `custom-fields.manage`            | 201 `{ data }`; `PATCH` and `DELETE` need `If-Match` (API-13); `DELETE` archives and answers 204. The routes are the plugin's own, so that the rules of a key are in one place |
| `POST /api/v1/custom-fields/definitions/:id/purge`                     | `custom-fields.manage`            | 202; the job removes the key from the values, then deletes the definition                                                                                                      |
| `GET /api/v1/custom-fields/:entity/records?filter[key][eq]=v`          | the permission to list the entity | the page of the entity list for the records whose value of `key` equals `v`                                                                                                    |

## Behavior

- **CF-01** An entity opts in with `customFields({ entity })` under `extends`. A name that is not `<module>.<Entity>` or a table over 40 characters is `DATA_EXTENSION_INVALID`; an entity that no module declares and a second opt-in of the same entity stop the boot with `DATA_EXTENSION_TARGET_UNKNOWN` and `DATA_EXTENSION_TABLE_CLASH`. A record that has no value reads `customFields` as `null`. A definition for an entity that did not opt in is `CUSTOM_FIELD_ENTITY_UNKNOWN` (422).
- **CF-02** A definition has a `key` (camelCase, 1 to 40 characters, not one of the fields of the entity), a `label` by language (English needed), a `type` of `text`, `number`, `date`, `boolean` or `select`, `options` (1 to 50 values of at most 100 characters, `select` only), `required` and `position`. The pair entity and key is unique in a tenant. A tenant sees only its definitions.
- **CF-03** A write of `customFields` through the record routes, a bulk call or an import is checked against the active definitions of the tenant: an unknown key, a value of the wrong type (a `text` of at most 4000 characters, a finite `number`, a `date` as `YYYY-MM-DD`, a `boolean`, a `select` among its options) and a `required` key without a value are refused with 400 and a problem at the path `body.customFields.<key>`. A `null` for a key that is not required is kept as `null` and reads as no value; for a `required` key it is refused. An update that sends the object replaces it, as any field; it does not merge, so the admin control sends back every key that it read. **Known limit:** the check runs on a field that is sent, as the check of every `f.custom` does, so a create that leaves `customFields` out is not asked for its required keys. The admin control gives a new form the empty object, so a form of the admin is always asked, and shows the problems of the keys on the field; a call of the API that leaves the field out is still not checked.
- **CF-04** The rights are those of the record: a caller who may not read the entity does not get the values, and the `read` and `update` permissions of `customFields({ entity, read, update })` close the field as they do any field: a caller without `read` does not see the key in the answer, one without `update` is refused with 403, and neither may use the field in the filter route. Without `read`, whoever reads the record reads the values, so `bieberkit check custom-fields` gives a warning (`BK_CF_NO_FIELD_PERMISSION`) for each entity that opts in with no `read`; it does not fail the check. The definitions are read with `custom-fields.read`, which every role that edits the entity should hold.
- **CF-05** The filter is equality on one key of a definition, in the tenant, through the route of the plugin. The ids that match are intersected with the list of the entity, so the rows, the fields and the permission are those of the list route; at most 1000 ids are looked at, and a larger match is `CUSTOM_FIELD_FILTER_TOO_WIDE` (422). Another operator, a key that is not an active definition, or a value that does not fit the type is `CUSTOM_FIELD_FILTER_UNSUPPORTED` (400).
- **CF-06** Removing a definition archives it: the stored values stay, writes no longer ask for the key, and a value that is sent for it must still fit its type, so that an update, which replaces the object, can send back what is stored. A purge removes the key from the values of every record of the tenant in batches of 200, each batch in its own transaction, and then deletes the definition; it is the audit entry `custom-fields.purge` with the entity, the key and the number of records, and no value. A purge that is queued twice does the work once.
- **CF-07** The definitions screen lists, makes, orders, archives and purges definitions of an entity; the control of the widget `custom-fields` draws one input for each active definition and shows the keys of an archived one as read-only text. Messages in en, vi and zh.

## Tables

`custom-fields.Definition` (`bk_custom_field_definitions`, tenant, no generated routes; unique on tenant, entity and key): `id`, `tenantId`, `entity`, `key`, `label` (JSON text by language), `type`, `options` (JSON text, `null` unless `select`), `required`, `position`, `archivedAt` (the archive; it is not soft delete), `version`, `createdAt`, `updatedAt`. One extension table `cf_<entity>` for each entity that opted in, made by the compiler from `extends` (`id`, `record`, `customFields` JSON).

## Errors

| Code                              | Status | Fix                                                   |
| --------------------------------- | ------ | ----------------------------------------------------- |
| `CUSTOM_FIELD_ENTITY_UNKNOWN`     | 422    | Opt the entity in with `customFields` under `extends` |
| `CUSTOM_FIELD_KEY_INVALID`        | 422    | Use camelCase that is not a field of the entity       |
| `CUSTOM_FIELD_KEY_TAKEN`          | 409    | Use another key, or archive and purge the old one     |
| `CUSTOM_FIELD_NOT_ARCHIVED`       | 409    | Archive the definition before it is purged            |
| `CUSTOM_FIELD_FILTER_UNSUPPORTED` | 400    | Filter by `eq` on the key of an active definition     |
| `CUSTOM_FIELD_FILTER_TOO_WIDE`    | 422    | Narrow the filter with one that the entity list has   |

## Configuration

Nothing is read from the environment. The cache of the definitions lasts 30 seconds and is dropped when a definition changes in this process.

## Tests

By requirement ID, next to the code, the data on SQLite, PostgreSQL and MySQL (`describeDialects`, `createTestApp`). The equality on a JSON key is one query of the ORM, `{ customFields: { [key]: value } }`, and it gives the same rows on the three dialects (CF-05), so the plugin writes no fragment for a dialect. The purge batch and `CUSTOM_FIELD_FILTER_TOO_WIDE` are tested at the service, with a batch of 2 and a width of 1.

CF-01 a definition for an entity that did not opt in; the opt-in refused at boot; CF-02 key, type, options and the uniqueness in a tenant, another tenant sees none; CF-03 a definition added at runtime validates a write and refuses a wrong type, an unknown key and a missing required key, also through a bulk call and an import; CF-04 a caller who may not read the record gets no values, a mask closes the field; CF-05 equality finds the records, a range or an unknown key is refused with a stable code, another tenant finds none, the rows follow the rights of the list; CF-06 an archived definition keeps its data, a purge removes it in batches and writes the audit entry; CF-07 messages and the rules of the control (unit tests; no browser test yet).

## Screens

`/custom-fields` (menu group system, `custom-fields.read`): a choice of the entities that opted in (the ones whose form has a field of the widget), the definitions of the entity with their state, and, with `custom-fields.manage`, new, edit (label, options, needed, order), archive and, for an archived one, purge. The control of the widget draws one input for each active definition by its position and shows the keys of an archived one as read-only text. `@bieberkit/admin-antd` gives a control the optional `entity` of its form (`FieldProps.entity`) for this.

## Slices

1. This spec and ADR 0066. 2. The tests (the maintainer read them). 3. The plugin: `customFields`, the entity, the check, the routes and the purge job. 4. The admin: the screen and the control. 5. The spec, the roadmap and the changeset.

## Open questions

- Whether the check may read the definitions through a holder that the plugin sets at boot, or `http` should get a contribution for runtime checks (Option B of the ADR).
- Whether `filter[customFields.color][eq]` should one day work in the entity list; that needs queryable extension fields in `data`.
