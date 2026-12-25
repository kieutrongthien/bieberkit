<!--
  BieberKit

  @file        skills/bieberkit-add-entity/references/entity-options.md
  @description Reference of the options of defineEntity: tenant, soft delete, permissions, api, admin, features, state machines, sequences, privacy and the ORM override.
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

# The options of `defineEntity`

```ts
defineEntity({
  name, table, fields,                       // required
  tenant?, softDelete?,                      // row ownership and deletion
  permissions?, api?,                        // who may call what, and which routes exist
  admin?, label?,                            // the admin list and the names
  features?, importKey?,                     // comments, tags, attachments, timeline; natural key of an import
  retention?, subjectField?,                 // privacy
  orm?,                                      // escape hatch
});
```

## The required three

- `name`: `<module>.<Name>`, lower case module then a capitalized name, such as `crm.Customer`. The module part is the folder the file is in, and it prefixes the permission and the events.
- `table`: snake case, at most 40 characters, starting with the module (`crm_customers`). `make:entity` writes it.
- `fields`: exactly one `id: f.id()`. See [the fields](fields.md).

## Standard columns

Every table has `version`, `created_at`, `updated_at`, `created_by` and `updated_by` without you declaring them. `tenant: true` adds `tenant_id`. `softDelete: true` adds `deleted_at` and `deleted_token`.

## `tenant: true`

Each row belongs to one tenant. Every query adds the tenant of the request, a caller never reads another tenant's row (it is a 404, not a 403), and `.unique()` is per tenant. Services read and write through the request context, so they pass no tenant. A job or a test sets one with `runAsTenant(tenantId, fn)` from `@bieberkit/data/orm`. Raw SQL does not pass the filter: `bieberkit check tenant-sql` warns when a statement names a tenant table without `tenant`.

## `softDelete: true`

`DELETE` sets `deleted_at` and the row leaves lists and gets. A unique field can be reused after the delete, because the unique key includes `deleted_token`. `softDelete(em, row)` and `restore(em, row)` from `@bieberkit/data/orm` do it from a service.

## `permissions`

```ts
permissions: {
  read: 'crm.customer.read', create: 'crm.customer.create',
  update: 'crm.customer.update', delete: 'crm.customer.delete',
  fields: { email: { read: 'crm.customer.read-pii' }, creditLimit: { update: 'crm.customer.set-limit' } },
}
```

A permission is `<module>.<entity>.<action>`, lower case. When a key is missing the route uses that form from the name of the entity, so write them anyway to keep them greppable. `fields` hides a field from callers without the permission (a read) or refuses their write (an update). Rows a caller may see (`read-own`) are a scoped permission: see `bieberkit-permissions`.

## `api`

`{ list, get, create, update, delete }`, each `true` to turn the route on. With no option there are no routes. The path is `/api/v1/<module>/<resource>`, with `<resource>` the table without the module prefix and with hyphens (`crm_sales_orders` gives `/api/v1/crm/sales-orders`).

| Option   | Route         | Answer                                                                                                                                                                                                                                                                                   |
| -------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `list`   | `GET /`       | `{ data, meta: { pageSize, nextCursor } }`. Query: `pageSize` (25, at most 100), `cursor`, `sort=-createdAt,name`, `filter[field][op]=value` (`eq ne in lt lte gt gte null`), `include=owner`, `fields=code,name`, `locale=vi`, `withTotal=true`. Filter and sort only on indexed fields |
| `get`    | `GET /:id`    | `{ data }` and `ETag: W/"<version>-<digest>"`                                                                                                                                                                                                                                            |
| `create` | `POST /`      | 201, `Location`, `{ data }`                                                                                                                                                                                                                                                              |
| `update` | `PATCH /:id`  | Needs `If-Match: "<version>"` (428 without it, 412 `DATA_VERSION_STALE` when stale, with the current row in `current`)                                                                                                                                                                   |
| `delete` | `DELETE /:id` | 204. Needs `If-Match`                                                                                                                                                                                                                                                                    |

Writes run in one transaction with the outbox event (`crm.customer.created`, `.updated`, `.deleted`) and an audit entry. An entity with `f.state` gets `POST /:id/actions/<transition>` for each transition. An entity with `.aggregatable()` fields gets `GET /aggregate?groupBy=tier&sum=visits&count=true`.

## `admin`

`{ title: 'name', list: ['code', 'name', 'tier', 'owner'], icon: 'users' }`: the field that titles a record, the columns of the list, the menu icon. `label: { en: 'Customer', vi: 'Khách hàng' }` names the entity in each language (English is required).

## State machines

```ts
status: f.state({
  initial: 'new',
  transitions: {
    qualify: { from: ['new'], to: 'qualified', permission: 'crm.customer.qualify' },
    lose: { from: ['new', 'qualified'], to: 'lost' },
  },
}),
```

A new row starts in `initial`. The state changes only through a transition (`DATA_STATE_DIRECT_WRITE` otherwise): by the generated route, or in a service with `transition(em, schema, row, 'qualify', input?)` from `@bieberkit/data/orm`. A transition checks `from` (`DATA_TRANSITION_NOT_ALLOWED`, 409), takes an optional `input` schema (`DATA_TRANSITION_INPUT_INVALID`, 422), and adds the outbox event `<module>.<resource>.<transition>`, an audit entry and a timeline entry in the same transaction. Without `permission` the route asks for `update`. An approval is a transition, never an `if` in a handler.

## Sequences

`number: f.sequence({ pattern: 'INV-{yyyy}-{seq:5}', resetEvery: 'year' })` gives `INV-2026-00042`. The number is taken inside the saving transaction, so it is unique, has no gap, and a rolled back save gives the number back. A value given by an import is kept.

## `features`

`features: ['comments', 'tags', 'attachments', 'timeline']` turns on shared tables, so the entity adds no table of its own. A service uses `addComment`, `addTag`, `addAttachment`, `addTimeline` and the matching `list*` and `remove*` of `@bieberkit/data/orm`. A record that is not visible to the caller is `DATA_RECORD_NOT_FOUND`; a feature that is not listed is `DATA_FEATURE_DISABLED`.

## Privacy and imports

- `importKey: 'code'`: the natural key (a `.unique()` string, email or int) that an import uses to skip, overwrite or refuse a row. Without it an import only creates.
- `retention: { after: '24 months', action: 'anonymize' | 'delete' }` and `subjectField: 'email'` (a `.pii()` string or email that names the person) belong to the `privacy` plugin: `node_modules/@bieberkit/plugin-privacy/docs/privacy.md`.
- `.encrypted()` needs `APP_KEY` (and `APP_KEY_PREVIOUS` after a rotation): `DATA_ENCRYPTION_KEY_MISSING` or `_INVALID` otherwise.

## `orm` (escape hatch)

`orm: { indexes: [{ properties: ['a', 'b'] }], uniques: [{ properties: ['a', 'b'] }], properties: {...} }` adds a composite index, a composite unique, or MikroORM property metadata. Use it only when the field flags cannot say it. `bieberkit check orm` warns about it (`BK_ORM_OVERRIDE`).

## Errors of a definition

`DATA_ENTITY_INVALID` (a bad name, table, reserved field name, condition or relation), `DATA_FIELD_INVALID` (a builder or a modifier), `DATA_FIELD_CUSTOM_CALLBACK` (`f.custom` with a function for `zod`). The message names the field and the fix.
