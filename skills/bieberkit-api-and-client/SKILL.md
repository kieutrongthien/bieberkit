---
name: bieberkit-api-and-client
description: Work with the HTTP API of a BieberKit project: add a custom route beyond the generated CRUD, shape its schema and errors, make it idempotent or cacheable, read the OpenAPI document, and call the API with the generated typed client. Use when asked for an endpoint, a webhook receiver, a report route, an API client, a 400, 401, 403, 412, 422 or 428.
---

<!--
  BieberKit

  @file        skills/bieberkit-api-and-client/SKILL.md
  @description Skill that adds custom routes, reads the OpenAPI document and uses the typed client in a generated project.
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

# The API and the client

An entity with `api: { ... }` already has its routes (`bieberkit-add-entity`). Add a route yourself only for what CRUD does not say: an action, a report, a public endpoint, a callback. Every route has a response schema and exactly one of a permission or `public: true`.

## Steps: a custom route

1. Write `routes/<name>.ts` in the module with `defineRoute({ method, url, permission | public, schema, handler })` ([the example](references/routes.md)). The url starts with `/api/v1/<module>/`.
2. **Schema**: `params`, `query` and `body` are JSON Schema (draft 2020-12) and are checked before the handler runs (400 `HTTP_VALIDATION_FAILED`, with `errors: [{ path, code, message }]`). `response` has one schema for each status the handler may answer, and at least one 2xx. Use `additionalProperties: false` on a body: an unknown field is refused.
3. **The handler** is `(ctx) => result`. It parses nothing, checks no permission and opens no transaction: it calls a service (`ctx.services.deals.win(id)`, `bieberkit-services-and-events`) and returns the body. `ctx.status(201)` sets another status (one the response schema names); `ctx.header(name, value)` sets a header.
4. List the route in `routes: [...]` of the module.
5. Optional flags: `idempotent: true` (a POST that honors `Idempotency-Key`), `requiresIfMatch: true` (documents the header; check it with `expectVersion`), `cache: { sMaxAge, tags }` (a **public** GET only), `deprecated: { since, sunset, link }`.
6. `bieberkit routes` lists every route with its permission. `bieberkit generate` writes `.bieberkit/openapi.json` and `packages/client/`.
7. Test it through `createTestApp` (`bieberkit-write-tests`): success, 401, 403, 400 and the conflict case.

## Steps: call the API

- **From the project**: `import { createClient } from 'my-project-client'` (the name of the project without its scope and `-client`, as in `packages/client/package.json`): `createClient({ baseUrl, fetch?, headers?: () => headers, credentials? })` gives a typed function for every operation, such as `getCrmCustomers({ query })` ([the client](references/client.md)). `bieberkit client:generate` rewrites it; never edit it.
- **From outside**: give the people `bieberkit openapi --out openapi.json`, or the file `.bieberkit/openapi.json`.

## Rules

- A response is `{ data: ... }` for one row, `{ data: [...], meta: { pageSize, nextCursor } }` for a list, and problem+json for an error: `{ type, title, status, detail, code, traceId, instance, fix? }`. Never invent another shape for an error: throw `HttpError(code, status, message, fix)`.
- `PATCH` and `DELETE` need `If-Match: "<version>"` (428 without it, 412 `DATA_VERSION_STALE` when stale; the problem carries `current`).
- A browser that calls from another origin needs an `X-CSRF-Token` from `GET /api/v1/csrf`; same-origin calls and token or API key callers need none (`HTTP_CSRF_FAILED`, 403).
- A route that changes state is never a `GET`.
- Files go straight to storage by signed URL, not through a JSON body (`HTTP_BODY_TOO_LARGE`, 413).
- Lists page by cursor (`pageSize` at most 100, `cursor`), filter with `filter[field][op]=value` on indexed fields only, sort with `sort=-createdAt,name`.

## Common errors

| Code                                | Meaning and fix                                                          |
| ----------------------------------- | ------------------------------------------------------------------------ |
| `HTTP_ROUTE_INVALID` (500)          | A route needs a permission or `public`, and a response schema with a 2xx |
| `BK_ROUTE_NO_PERMISSION`            | The same, found by `bieberkit check routes`                              |
| `HTTP_VALIDATION_FAILED` (400)      | Read `errors[].path`: `body.name`, `query.pageSize`, `params.id`         |
| `HTTP_PRECONDITION_REQUIRED` (428)  | Send `If-Match`                                                          |
| `HTTP_IDEMPOTENCY_KEY_REUSED` (422) | The same `Idempotency-Key` with another body                             |
| `HTTP_TOO_MANY_REQUESTS` (429)      | Wait for `Retry-After`                                                   |

## References

- [Routes](references/routes.md): a read route and a write route that compile, the schema rules and the flags.
- [The client and the OpenAPI document](references/client.md): the generated client, the errors it throws, pagination, and what `generate` writes.

Docs: `node_modules/@bieberkit/http/docs/http.md` (errors, entity routes, transitions, bulk, idempotency, CSRF, `http.fetch`), `node_modules/bieberkit/docs/cli.md` ("Behavior of C3").
