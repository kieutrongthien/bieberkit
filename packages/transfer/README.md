<!--
  BieberKit

  @file        packages/transfer/README.md
  @description The readme of @bieberkit/transfer: what an export reaches and how a module declares one.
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

# @bieberkit/transfer

Rows of any kind of data leave as a file, with the rules of the API: the permissions, the rows and the fields of the caller, asked again in the worker when the file is made. Every export is in the audit log, and its file is private and removed after a time. Import comes next (ADR 0045, `docs/modules/transfer.md`).

A server wires it by itself: every entity with `api.list` can be exported. A module declares another kind of data with `defineTransfer`:

```ts
const contacts = defineTransfer({
  name: 'crm.contacts',
  label: { en: 'Contacts' },
  columns: [{ key: 'email', label: { en: 'Email' }, kind: 'text' }],
  export: { permission: 'crm.contact.read', read: async (input, context) => ({ rows: [] }) },
});

export default defineModule({ name: 'crm', transfers: [contacts] });
```

## XLSX

`@bieberkit/transfer/xlsx` writes and reads XLSX on a thread of a worker pool. Writing is built in. Reading needs `read-excel-file` in the application; without it the answer is `TRANSFER_XLSX_UNAVAILABLE`. A file that someone sent is unpacked by this package within its budget, each part only as long as the directory of the zip says, and only what was checked is given to the reader.
