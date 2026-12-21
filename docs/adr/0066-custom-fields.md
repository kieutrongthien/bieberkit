<!--
  BieberKit

  @file        docs/adr/0066-custom-fields.md
  @description ADR 0066: runtime custom fields as a plugin that stores values in one JSON column of an extension and checks them against definitions that an administrator writes (MOD-10).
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

# 0066. Custom fields at runtime

- Status: Accepted
- Date: 2026-12-18
- Deciders: Bieber Kieu
- Requirements: MOD-10, PLG-06, MOD-13, UI-35, API-13, AUTHZ-02, SEC-01, P1, P8

## Context

MOD-10: fields that administrators add without code come from an optional `custom-fields` plugin, which stores the values in a JSON column that a runtime schema validates. Filtering on them is limited to equality. Nothing of it exists.

What the code does today decides the shape:

- Entities, routes, the JSON Schema, Zod and `_meta` are compiled **at boot** from `EntityDef`. A field that an administrator adds later cannot become a column or a route.
- `extends` (ADR 0033) gives an entity fields that live in a table of the extending plugin, with one row for each record. The record routes, exports, imports and documents read and write them with the record. An extension field is **not queried**: `listPage` leaves it out of filters and sorts.
- `f.custom({ zod, ... })` is checked on every write by `validateCustomFields` with `safeParseAsync`, so a schema value may hold an async check. A write through a route, a bulk call or an import all pass the same `prepare`.
- A form draws a field with the widget that its `FieldAdmin.widget` names, and a plugin brings a control for a widget in the slot `fields` (UI-35, slot 6). A plugin brings the tab of a record in the slot `recordTabs` (slot 5).

## Options

| Option                                                                           | For                                                                                                                   | Against                                                                                                                          |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| A. An extension with one JSON field, checked by a schema that reads definitions  | Values travel with the record in the API, export, import and documents; no change to `defineEntity`, `http` or `data` | The schema value reads definitions through a holder that the plugin sets at boot; equality filtering needs a route of the plugin |
| B. A new contribution in `@bieberkit/http` for runtime checks and `_meta` fields | No holder; the list route could filter                                                                                | A new public API of `http`, `data` and `admin-core` for one plugin; the form and `_meta` change for everybody                    |
| C. Values in a table of the plugin with its own routes and a tab, like a feature | Nothing of the record changes                                                                                         | Values are not in the API of the record, nor in exports and documents; two ways to read a record (P1)                            |
| D. Do nothing                                                                    | No code                                                                                                               | MOD-10 stays open and every project builds its own                                                                               |

## Decision

Option A. A plugin `@bieberkit/plugin-custom-fields` (`plugins/custom-fields`, made with `make:plugin`).

1. **The owner of an entity opts it in with one line**, in the module that declares it: `extends: { 'sales.Invoice': customFields({ entity: 'sales.Invoice' }) }`. The helper returns a `defineExtension` with the table `cf_<module>_<entity>` and one field `customFields`, an `f.custom` with a JSON column, a JSON Schema of an object, and the widget `custom-fields`. An entity that did not opt in has no custom fields, and the plugin has no list of entities to configure (P8: nothing is read from the environment).
2. **Definitions are an entity of the plugin**, `custom-fields.Definition`, in the tenant: `entity`, `key` (camelCase, unique for an entity and a tenant), `label` by language (English needed), `type` (`text`, `number`, `date`, `boolean`, `select`), `options` of a `select`, `required`, `position`. An administrator makes them in a screen of the plugin, with the permission `custom-fields.manage`. A definition may name only an entity that opted in.
3. **A write is checked against the definitions of the tenant.** The Zod value of the field holds an async check that reads the definitions of the entity (cached for a short time, dropped when one changes) and refuses a key that has no active definition, a value of the wrong type, a `required` key with no value, and a value of a `select` that is not one of its options. The refusal is `HTTP_VALIDATION_FAILED` (400) with an issue at the path `body.customFields.<key>`, as every other refusal of a body. The check runs on a field that is sent, as that of every `f.custom`, so a create that leaves `customFields` out is not asked for its required keys (a known limit); the admin control always sends the object. A `null` for a key that is not required is kept as `null`. The holder that gives the check its database is set when the plugin boots; this is the one piece that Option B would not need, and the price of leaving `http` alone.
4. **Equality only, through the plugin.** `GET /api/v1/custom-fields/:entity/records?filter[<key>][eq]=<value>` finds the ids in the tenant with one equality on the JSON key and answers the page of the entity list for those ids, so the rights, the rows and the fields are those of the entity list. Any other operator, a key that is not a definition, or a key of a `text` longer than 255 characters is refused with `CUSTOM_FIELD_FILTER_UNSUPPORTED` (400). The entity list route itself does not take the filter (extension fields are not queried), and the ADR does not change that.
5. **Removing a definition keeps the data.** A definition is archived (`archivedAt`), not deleted: the stored values stay in the records, writes no longer ask for the key, and a value that is sent for it must still fit its type, because an update replaces the object and has to be able to send back what is stored. The admin shows the archived values read-only. `POST /api/v1/custom-fields/definitions/:id/purge` queues the job `custom-fields.purge`, which removes the key from the values of every record in batches (each batch its own transaction), and then deletes the definition. A purge is in the audit log.
6. **The admin** has the definitions screen (menu entry and page, slot 1 and 2) and the control of the widget `custom-fields` (slot 6), which reads the definitions of the entity from `GET /api/v1/custom-fields/definitions?entity=` and draws one input for each. Messages in en, vi and zh.
7. **Rights.** The values are one field of the record, so the permissions and masks of the entity apply to them (a mask on `customFields` is possible with `permissions.fields`). The helper takes `read` and `update` permissions for the whole field, which close it in the answer, in a write and in the filter route. A definition has no permission of its own (my call: one mask for the field is enough for a first version).
8. **One small change outside the plugin.** `@bieberkit/admin-antd` gives the control of a field the optional `entity` of its form (`FieldProps.entity`), because the control cannot otherwise know whose definitions to read. It is additive and the slot list of UI-35 does not change.

## Consequences

- Easier: a project gets runtime fields in the API of the record, in exports, imports and documents, with one line in the module of the entity.
- Harder: the filter on a custom field is not part of the entity list (`filter[customFields.color]` does not exist), and a client uses the route of the plugin. A list column of a custom field is not drawn.
- Dependencies (P9): none.
- Ruled out in this slice: types other than the five (money, relations, multi-select, files), a range or `like` filter, a custom field in a sort, localized values, a field that depends on another (UI-11 `visibleWhen`), definitions in code.

## Spec changes

- §10.5: MOD-10 says that the entity opts in with `customFields({ entity })`, that definitions are per tenant, and that removal keeps the data until a purge. New requirements CF-01 to CF-07 (`docs/modules/custom-fields.md`), in a new §15.11 (§10.7 is workflows).
- §11.3 or the list of first-party plugins: `custom-fields`.
- Changelog line.

## Follow-ups

- The filter in the entity list, if a second plugin needs a queryable extension field (a change of `data` and `http` that this ADR leaves out).
- A browser test of the control and of the definitions screen; a native reader of the Vietnamese and Chinese texts.
