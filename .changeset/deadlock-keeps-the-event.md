---
'@bieberkit/data': patch
---

A deadlock on MySQL or MariaDB no longer loses events of the outbox (MOD-18, ADR 0010). When the server ended the transaction of the dispatcher while it deleted the delivered rows, only the delete was tried again: the jobs of the batch were gone with the transaction, the row was deleted all the same, and the batch was counted as delivered. The whole batch now starts again from the claim, on every database, up to five times. A subscriber may get an event twice, as before (at least once).
