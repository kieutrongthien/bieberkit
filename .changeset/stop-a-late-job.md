---
'@bieberkit/queue': minor
'@bieberkit/http': minor
'@bieberkit/transfer': patch
'@bieberkit/plugin-webhooks': patch
'create-bieberkit': patch
---

A job that passes its `timeoutMs` is told to stop (Q-16, ADR 0071). Before, it went on while its retry started. The handler gets `context.signal`, which is aborted at the timeout, and the next delivery waits until the handler has ended, at most 10 seconds. `http.fetch` takes a `signal`. A bulk call, an export and the delivery of a webhook listen to it: a bulk call that runs out of time now changes no row. A handler needs no change; a test that builds a `JobContext` by hand has to add a `signal`.
