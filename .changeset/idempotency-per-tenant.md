---
'@bieberkit/http': patch
---

An `Idempotency-Key` belongs to a tenant too: the same person who sends the same key in another tenant runs the request, and is not told the answer of the first tenant (DATA-19).
