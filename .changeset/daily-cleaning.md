---
'@bieberkit/auth': patch
'@bieberkit/server': patch
---

The scheduler deletes every day at 04:11 UTC what the framework writes down and never reads again: the finished jobs of the `database` queue and the ids of the handled events after seven days, and the counters of the rate limits after one (MOD-18). Before, nothing called the functions that delete them, and the tables only grew. Dead and waiting jobs stay. `@bieberkit/auth` exports `purgeRateLimits`.
