---
'@bieberkit/http': patch
'@bieberkit/server': patch
---

All web processes of a project answer for one `Idempotency-Key`: the server keeps the answers in the cache of the project (§13.1). Before, each process had a store of its own, so a retry that reached another replica did the write again. Several web processes need `CACHE_DRIVER=redis`, which the check of the environment asks for in production already. An answer that cannot be kept, because the cache is away, is still sent, and is logged. The memory store of `@bieberkit/http` drops the keys that expired.
