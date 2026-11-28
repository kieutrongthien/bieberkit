---
'@bieberkit/http': minor
'@bieberkit/cache': minor
'@bieberkit/core': minor
'@bieberkit/server': minor
'@bieberkit/testing': minor
---

Site composition (API-10, COMP-01 to COMP-03, SEO-07).

- A module contributes `fragments` made with `defineFragment`; the server then answers `GET /api/v1/site/pages/:slug` and `GET /api/v1/site/layout`, each fragment cached under its tags.
- `purgeSite(em, tags)` writes an outbox event; after commit the cached fragments are dropped and the CDN is told.
- `@bieberkit/cache` has the `PurgeDriver` contract and the drivers `@bieberkit/cache/purge-webhook` and `@bieberkit/cache/purge-cloudflare`, chosen with `CDN_PURGE`.
- `@bieberkit/server` now depends on `zod` (the version the other packages already use), for the input of the purge job.
