---
'@bieberkit/server': patch
---

A bulk call above 100 rows runs as a queued job. The server registered the routes of the entities without a queue, so such a call was refused with `HTTP_BULK_TOO_LARGE`, and `GET /api/v1/_jobs/:id` was not served. The worker asks the permissions again with the same authorizer as the web role.
