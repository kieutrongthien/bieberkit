<!--
  BieberKit

  @file        skills/bieberkit-add-entity/references/fields.md
  @description Reference of the field builders and modifiers of defineEntity, with the shape each has in the API.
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

# The fields

Fields are declared with `f` from `@bieberkit/data`. Each builder returns an immutable descriptor, and every modifier returns a new one. A builder checks its own options and a modifier checks the kind it is put on: a refusal is `DATA_FIELD_INVALID` and its message says what to remove. The source is `node_modules/@bieberkit/data/docs/data.md`, section "Field DSL".

## Builders

| Builder                                         | Holds                                     | In the API                             | Notes                                                                                                                                                                                                        |
| ----------------------------------------------- | ----------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `f.id()`                                        | UUIDv7 primary key                        | text                                   | Declared once, named `id`                                                                                                                                                                                    |
| `f.string({ min?, max, compare? })`             | Text, `max` 1 to 4096 code points         | text                                   | `compare`: `'exact'`, `'ci'` (case folded) or `'ci_ai'` (case and accents folded). Counted in code points, NFC normalized. A required one refuses white space only; add `min: 1` to refuse an empty text too |
| `f.text({ max? })`                              | Long text, up to 65535                    | text                                   | Never `.index()` or `.unique()`. A required one refuses white space only                                                                                                                                     |
| `f.email()`                                     | Address, max 254                          | text                                   | Compared as `ci`                                                                                                                                                                                             |
| `f.oneOf(['a','b'])`                            | One of the listed strings                 | text                                   | A `varchar`, never a database enum. The default must be one of the values                                                                                                                                    |
| `f.int({ min?, max? })`                         | 32-bit integer                            | number                                 |                                                                                                                                                                                                              |
| `f.boolean()`                                   | true or false                             | boolean                                |                                                                                                                                                                                                              |
| `f.date()`                                      | A calendar day                            | `"2026-12-23"`                         | No time zone                                                                                                                                                                                                 |
| `f.dateTime()`                                  | An instant, UTC                           | ISO 8601 text                          | Accepted only in UTC with a `Z` (`2026-12-23T08:00:00Z`), never with an offset such as `+07:00`                                                                                                              |
| `f.decimal({ precision, scale })`               | Exact number, precision 1 to 15           | text, `"12.30"`                        | Stored as a scaled bigint. Never use a float for money                                                                                                                                                       |
| `f.money({ currency })`                         | An amount in minor units and its currency | `{ amount: "12.30", currency: "USD" }` | Two columns, `<name>_minor` and `<name>_currency`. `currency` may be left out on input                                                                                                                       |
| `f.sequence({ pattern, resetEvery? })`          | A document number the server gives        | text, read only                        | `pattern` has one `{seq:N}` (N 1 to 12) and may have `{yyyy}`, `{yy}`, `{mm}`: `'PO-{yyyy}-{seq:5}'` gives `PO-2026-00042`. `resetEvery`: `'year'`, `'month'` or `'never'`. No gaps, unique per tenant       |
| `f.createdAt()`, `f.updatedAt()`                | The two dates of the record               | ISO text, read only                    | Optional: the columns exist without them. Declare them to show them in the admin and the API                                                                                                                 |
| `f.belongsTo(() => Other)`                      | Many to one                               | `<name>Id` (UUID text)                 | `include=<name>` on a list loads the row                                                                                                                                                                     |
| `f.hasOne(() => Other)`                         | One to one; the key is on the other side  |                                        | The other entity has exactly one relation that points back, else `DATA_ENTITY_INVALID`                                                                                                                       |
| `f.hasMany(() => Other).inline()`               | A collection saved with its parent        | array                                  | Only with `.inline()`                                                                                                                                                                                        |
| `f.state({ initial, transitions })`             | A status that moves by named transitions  | text, read only                        | See [the options](entity-options.md)                                                                                                                                                                         |
| `f.file({ accept? })`, `f.image({ accept? })`   | The id of a media record                  | text                                   | Needs the `media` plugin. `accept` is a list of media types such as `'image/*'` or `'application/pdf'`                                                                                                       |
| `f.custom({ column, jsonSchema, zod, tsType })` | A kind the framework does not have        | as `jsonSchema`                        | `zod` must be a schema value, never a function (`DATA_FIELD_CUSTOM_CALLBACK`)                                                                                                                                |

## Modifiers

| Modifier                                                    | Effect                                                                                                                                  | Refused on                                                                                                               |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `.optional()`                                               | The field may be left out or `null`                                                                                                     |                                                                                                                          |
| `.default(value)`                                           | Used when the field is left out. Must fit the kind                                                                                      | `f.id`, `f.money`, `f.sequence`, `f.createdAt`, `f.updatedAt`, `f.state` and relations                                   |
| `.unique()`                                                 | Unique per tenant among live rows (a soft deleted row does not block it)                                                                | `f.text`, `f.money`, `f.hasMany`, `f.hasOne`, a computed field that is not stored, an encrypted field                    |
| `.index()`                                                  | An index, which also lets the list route filter and sort on it (DATA-07: a filter on a field with no index is `DATA_FIELD_NOT_INDEXED`) | the same as `.unique()`                                                                                                  |
| `.searchable()`                                             | Included in search                                                                                                                      | any kind but `string`, `text`, `email`; encrypted fields                                                                 |
| `.aggregatable()`                                           | Allowed in `GET /<resource>/aggregate` (`groupBy`, `sum`, `count`)                                                                      | encrypted fields                                                                                                         |
| `.localized()`                                              | One value per language (`locale=vi`)                                                                                                    | any kind but `string`, `text`, `email`; together with `.unique()`                                                        |
| `.computed(fn, { stored? })`                                | Derived from the row. `stored: true` keeps a column that can be indexed                                                                 |                                                                                                                          |
| `.encrypted()`                                              | Ciphertext at rest (AES-256-GCM from `APP_KEY`), clear text to the code                                                                 | any kind but `string`, `text`, `email`; with `.index()`, `.unique()`, `.searchable()`, `.aggregatable()`, `.localized()` |
| `.pii()`                                                    | Personal data: listed in the data inventory, shown as `[redacted]` in logs and audit data                                               | `f.id`, dates of the record, `f.sequence`, `f.state`, `f.hasOne`, `f.hasMany`                                            |
| `.admin({ widget?, visibleWhen?, requiredWhen?, accept? })` | A hint for the admin form: the control, and conditions that the server also enforces                                                    |                                                                                                                          |

An optional field accepts `null`, which means no value: it may be left out or `null` on create, `null` clears it on update, and it reads as `null` when empty. A required field never accepts `null`. A computed field used in a filter or a sort needs `stored: true`. `.optional()` and `.default()` change what the create schema requires: a field is required unless it is optional or has a default. The server fills `id`, the standard columns, sequences, states, computed fields and the two dates, and refuses them in a body.

## Conditions in the form

`.admin({ visibleWhen, requiredWhen })` says when the admin shows a field and when it asks for it. A condition is data, not a function, so the server enforces it too: `{ field: 'tier', eq: 'vip' }`, `{ field, ne }`, `{ field, in: [...] }`, `{ field, set: true | false }`, combined with `all`, `any` and `not` (up to 8 levels). A field that a condition hides is not sent and is not required. `defineEntity` refuses with `DATA_ENTITY_INVALID` a condition that names an unknown field or the field itself, a hidden field that is neither optional nor has a default, and a field that a condition requires that is not optional. `.admin()` is refused on `f.id`, `f.createdAt`, `f.updatedAt`, `f.sequence`, `f.state`, `f.hasOne` and `f.hasMany`. See `node_modules/@bieberkit/data/docs/data.md`, section "Conditions of a field".

## The names

A field name is camel case (`dueDate`). The names `tenantId`, `version`, `createdBy`, `updatedBy`, `deletedAt`, `deletedToken` are reserved, and so is any name that would collide with a generated column: `<name>Cmp`, `<name>Minor`, `<name>Currency`, and `<name>Id` of a relation. The table name is snake case, at most 40 characters, and the entity name is `module.Entity`.

## What is not here

`f.json` and `f.array` do not exist. Use a related entity, `f.hasMany(...).inline()`, or `f.custom` with a JSON schema. Extra fields that an administrator adds at run time are the plugin `custom-fields` (`node_modules/@bieberkit/plugin-custom-fields/docs/custom-fields.md`).
