<!--
  BieberKit

  @file        skills/bieberkit-api-and-client/references/client.md
  @description Reference of the generated typed client, the OpenAPI document and what bieberkit generate writes.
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

# The client and the OpenAPI document

What `bieberkit generate` writes, how to call the API from a typed client, and how a failed call is read.

## What `bieberkit generate` writes

| File                                                      | Content                                                                                              |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `.bieberkit/types/entities.d.ts`                          | The `EntityRegistry`: `Row<'crm.Customer'>`, `CreateInput<...>`, `UpdateInput<...>` for every entity |
| `.bieberkit/schemas/<entity>.<create\|update\|read>.json` | The JSON schema of each shape                                                                        |
| `.bieberkit/openapi.json`                                 | The OpenAPI 3.1 document of every route                                                              |
| `.bieberkit/meta/plugins.json`                            | The resolved plugin graph                                                                            |
| `packages/client/`                                        | The typed client                                                                                     |

All are generated and carry `@generated`: never edit them. The same routes give the same bytes, so a diff of `packages/client` is a diff of the API. `bieberkit generate --check` writes nothing and exits `3` when a file is stale (`bieberkit check` reports `BK_GENERATED_STALE`). Commit `packages/client`; `.bieberkit` is not committed.

## The client

```text
import { createClient, ApiError } from 'my-project-client';

const api = createClient({ baseUrl: 'https://app.example.com', credentials: 'include' });   // no slash at the end

const page = await api.getCrmCustomers({ query: { pageSize: 50, sort: '-createdAt', filter: { tier: { eq: 'gold' } } } });
const created = await api.postCrmCustomers({ body: { name: 'Ada', email: 'ada@example.com' } });
const updated = await api.patchCrmCustomersById({
  path: { id: created.data.id },
  headers: { 'If-Match': `"${created.data.version}"` },
  body: { tier: 'gold' },
});
```

- The package name is the name of the project without its scope, then `-client` (`my-project-client`): read it in `packages/client/package.json`.
- Each operation is a function named from the method and the path: `GET /api/v1/crm/customers` is `getCrmCustomers`, `PATCH /api/v1/crm/customers/{id}` is `patchCrmCustomersById`. Open `packages/client/src/index.ts` to read the names; they are typed from the schemas.
- `ClientOptions`: `baseUrl`, `fetch` (a replacement, for tests or a server), `headers` (a function, read at each call, that answers the headers for a bearer token, an API key or a tenant: `headers: () => ({ authorization: `Bearer ${token}` })`), `credentials` (`'include'` for cookie sessions).
- A query object is written as `filter[name][eq]=Ann`.
- An error response throws `ApiError`, with the `status` and `problem`, the problem document (`code`, `detail`, `fix`, `traceId`), which is `undefined` when the answer had none. A value that already exists is 409 `HTTP_CONFLICT`. Branch on `code`, never on the text.

```text
try {
  await api.postCrmCustomers({ body });
} catch (error) {
  if (error instanceof ApiError && error.problem?.code === 'HTTP_CONFLICT') showDuplicate();
  else throw error;
}
```

## Paging

A list answers `{ data, meta: { pageSize, nextCursor, total? } }`. Pass `nextCursor` back as `cursor` until it is `null`. Ask for `withTotal: true` only when you need the count: it costs a second query. Use a cursor and not `page` beyond ten thousand rows (`HTTP_PAGE_TOO_DEEP`).

## Writing from a browser

Same-origin calls with the session cookie pass the CSRF check by `Sec-Fetch-Site: same-origin`. A call from another origin (an allowed one in `cors.origins`) first reads `GET /api/v1/csrf` and sends the token as `X-CSRF-Token` with its `Origin`. A call with a bearer token or an API key needs no CSRF token. Without it: 403 `HTTP_CSRF_FAILED`.

## Idempotent writes

Send `Idempotency-Key: <1 to 255 characters>` with a `POST` to a route that is `idempotent: true`. A repeat with the same key and body returns the first answer; the same key with another body is 422 `HTTP_IDEMPOTENCY_KEY_REUSED`; the same key while the first call runs is 409 `HTTP_IDEMPOTENCY_IN_PROGRESS`. Generate the key once per user action and reuse it on a retry.

## Calling another service from the server

Use `http.fetch` of `@bieberkit/http`, never `fetch`, `axios` or `got`: it has the SSRF guard, timeouts, retries of idempotent calls and a circuit breaker. `bieberkit check outbound` reports `BK_OUTBOUND_RAW` for a direct call in `apps/server`. Never call out from inside a transaction.
