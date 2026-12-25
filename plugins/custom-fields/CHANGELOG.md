<!--
  BieberKit

  @file        plugins/custom-fields/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/plugin-custom-fields.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @generated   pnpm changeset version (license header normalized)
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

# @bieberkit/plugin-custom-fields

## 1.2.0

### Patch Changes

- 53399cd: A required text refuses a value of white space only (SCH-09). Before, `{"name": "   "}` was stored for `f.string({ min: 1 })`. The routes, the imports and the forms of the admin now answer `required` at the field, also for a field that its `requiredWhen` asks for, a required custom field and the name of a person. Nothing is trimmed, an empty text is still for `min` to judge, and an optional field takes what it took. **A client that sends spaces to pass a required field now gets 400.** Stored rows stay as they are; an update that sends such a value again is refused. The OpenAPI document has a `pattern` for these fields.
- Updated dependencies [a1fb2bb]
- Updated dependencies [1efa345]
- Updated dependencies [ff40d94]
- Updated dependencies [a8d429d]
- Updated dependencies [17f5b46]
- Updated dependencies [7235f5f]
- Updated dependencies [05adaf5]
- Updated dependencies [5d4fafa]
- Updated dependencies [9785c73]
- Updated dependencies [7b8d864]
- Updated dependencies [439fa00]
- Updated dependencies [23b8f4d]
- Updated dependencies [49ddcc2]
- Updated dependencies [2a77760]
- Updated dependencies [4b08e5e]
- Updated dependencies [6e4ac5b]
- Updated dependencies [b0e8364]
- Updated dependencies [b817333]
- Updated dependencies [e352e8c]
- Updated dependencies [38c2462]
- Updated dependencies [53399cd]
- Updated dependencies [16b1d49]
- Updated dependencies [2b0b1c1]
- Updated dependencies [e7b6be5]
- Updated dependencies [f6eb111]
- Updated dependencies [2b15f3a]
- Updated dependencies [b28de5a]
- Updated dependencies [b703703]
- Updated dependencies [467167c]
- Updated dependencies [b2f4f76]
- Updated dependencies [6e592e4]
- Updated dependencies [21fdcd2]
- Updated dependencies [6266928]
- Updated dependencies [bb75a3a]
  - @bieberkit/http@1.2.0
  - @bieberkit/admin-core@1.2.0
  - @bieberkit/admin-antd@1.2.0
  - @bieberkit/data@1.2.0
  - @bieberkit/core@1.2.0
  - @bieberkit/queue@1.2.0

## 1.1.0

### Patch Changes

- 7b105c0: A new form of the admin gives `customFields` the empty object, so the keys that are required are asked for even when nothing is typed. A problem of the API inside the value of a field, such as `body.customFields.region`, is shown on that field and no longer lost.
- Updated dependencies [7b105c0]
- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/admin-antd@1.1.0
  - @bieberkit/data@1.1.0
  - @bieberkit/http@1.1.0
  - @bieberkit/queue@1.1.0
  - @bieberkit/admin-core@1.1.0
  - @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/admin-antd@1.0.0
  - @bieberkit/admin-core@1.0.0
  - @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0
  - @bieberkit/http@1.0.0
  - @bieberkit/queue@1.0.0

## 0.7.2

### Patch Changes

- Updated dependencies [f727da9]
- Updated dependencies [1db2b02]
  - @bieberkit/core@0.7.2
  - @bieberkit/admin-core@0.7.2
  - @bieberkit/admin-antd@0.7.2
  - @bieberkit/data@0.7.2
  - @bieberkit/http@0.7.2
  - @bieberkit/queue@0.7.2

## 0.7.1

### Patch Changes

- Updated dependencies [99006d9]
  - @bieberkit/http@0.7.1
  - @bieberkit/admin-antd@0.7.1
  - @bieberkit/admin-core@0.7.1
  - @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1
  - @bieberkit/queue@0.7.1

## 0.7.0

### Minor Changes

- 000f0d9: `@bieberkit/plugin-custom-fields` lets an administrator add fields to a kind of record at runtime (MOD-10, CF-01 to CF-07, ADR 0066): a module opts an entity in with `customFields({ entity })` under `extends`, the values are one JSON object in an extension table, and every write is checked against the definitions of the tenant (text, number, date, yes or no, one of a list, needed or not) with a problem at `body.customFields.<key>`. An archived definition keeps the stored values and a purge removes them in batches of 200; `GET /api/v1/custom-fields/:entity/records?filter[key][eq]=v` finds the records whose key equals a value. It adds the admin screen at `/custom-fields`, the control of the widget `custom-fields`, the table `bk_custom_field_definitions` and the permissions `custom-fields.read` and `custom-fields.manage`. `@bieberkit/admin-antd` gives `FieldProps` and the control of a field the new optional `entity`, the name of the entity whose form draws it.

### Patch Changes

- 1ef5ddd: The editor of a page or article has the writing on the left, and publish, language, address and summary on the right. Its toolbar uses one set of icons, stays in view, and a count of words and characters sits under it. `LanguageInput` and `languageName` name a language in the language of the person. Menu entries have icons and show their whole name as a title. The roles screen names every area and wraps its tags, and the settings screen names the groups of documents and privacy.

- Updated dependencies [62533dc]
- Updated dependencies [62533dc]
- Updated dependencies [2f93757]
- Updated dependencies [04b74cc]
- Updated dependencies [1ef5ddd]
- Updated dependencies [455bfe0]
- Updated dependencies [0bdd68e]
- Updated dependencies [0e54351]
- Updated dependencies [000f0d9]
- Updated dependencies [f3c55fb]
- Updated dependencies [601a1ad]
- Updated dependencies [3e3f8d5]
- Updated dependencies [c0d50a0]
- Updated dependencies [219af6a]
- Updated dependencies [e3472ad]
- Updated dependencies [2484d8e]
- Updated dependencies [7b23a56]
- Updated dependencies [156fd37]
- Updated dependencies [1477a26]
- Updated dependencies [0383e04]
- Updated dependencies [e93728e]
- Updated dependencies [97dc105]
- Updated dependencies [56df728]
- Updated dependencies [ea9e5b5]
- Updated dependencies [6a20dae]
  - @bieberkit/admin-antd@0.7.0
  - @bieberkit/admin-core@0.7.0
  - @bieberkit/core@0.7.0
  - @bieberkit/data@0.7.0
  - @bieberkit/queue@0.7.0
  - @bieberkit/http@0.7.0
