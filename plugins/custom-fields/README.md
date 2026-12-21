<!--
  BieberKit

  @file        plugins/custom-fields/README.md
  @description Explains how an entity opts in to custom fields, what a write is checked against, how the equality filter and the purge work, and the limits.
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

# @bieberkit/plugin-custom-fields

Lets an administrator add fields to a kind of record at runtime: text, number, date, yes or no, or one of a list. The value is saved with the record, travels in its API, export, import and documents, and is checked on every write.

```ts
import { customFields } from '@bieberkit/plugin-custom-fields';

// in the module that declares sales.Invoice
defineModule({ name: 'sales', extends: { 'sales.Invoice': customFields({ entity: 'sales.Invoice' }) } });
```

- The owner of an entity opts in with that one line. The values are one JSON object, `customFields`, in the table `cf_sales_invoice`; the entity table gets no column. `read` and `update` permissions of `customFields({ entity, read, update })` close the field like any field.
- A write is checked against the active definitions of the tenant: an unknown key, a value of the wrong type or a missing `required` key is a 400 with a problem at `body.customFields.<key>`. The check runs on a field that is sent, so a create that leaves `customFields` out is not asked for its required keys.
- The entity list does not filter by a custom field. `GET /api/v1/custom-fields/:entity/records?filter[key][eq]=value` does, by equality only, and answers the rows of the entity list with its rights. A match of more than 1000 records is refused.
- Removing a definition archives it: the values stay. `POST /api/v1/custom-fields/definitions/:id/purge` queues a job that removes the key from every record in batches of 200 and then deletes the definition.
- In the admin it gives the screen at `/custom-fields` and the control of the widget `custom-fields`, through its export `./admin`. React and Ant Design are optional peers.
- Needs the permissions `custom-fields.read` (every role that edits the entity) and `custom-fields.manage`.
- Design: [docs/modules/custom-fields.md](../../docs/modules/custom-fields.md), ADR 0066.

## License

Apache License 2.0. Copyright 2026 Bieber Kieu.
