---
'@bieberkit/workflows': minor
'@bieberkit/plugin-workflows': patch
---

A step runs once at a time. A worker takes a step with a lease before it runs it (`wake_at`, the time of a try and 30 seconds), so a second worker, a duplicate job or the sweep leaves it alone; before, two of them could run the same step together and only one result was saved. After a crash, or a try that outlives its lease, the sweep gives the run again and the step runs again, so a step must still be idempotent (`idempotencyKey`). A step has `timeoutMs` (1 ms to 1 hour, 5 minutes unless it says): a try that takes longer fails as a try, and `ctx.signal` is aborted so that a call that can be cancelled is. The admin does not show the lease of a run that is on its first try as its next try. No migration.
