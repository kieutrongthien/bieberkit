---
'@bieberkit/http': minor
---

A slow upload is no longer cut after 30 seconds. The limit of Node.js is one for the whole server, so the server now keeps the time of each request: a call of the API still has `requestTimeoutMs` (30 s) to arrive, a mount that takes bytes has `bytes.timeoutMs` (10 minutes by default), and what was not read of a refused file has the time of a call. A request that is too slow is `408 HTTP_REQUEST_TIMEOUT`.
