---
'@bieberkit/core': minor
'@bieberkit/queue': minor
'@bieberkit/server': minor
'@bieberkit/testing': patch
'@bieberkit/plugin-webhooks': minor
'@bieberkit/plugin-settings': patch
'create-bieberkit': patch
---

Dead jobs and the log of webhook deliveries are deleted after 30 days (Q-04, WH-05). Before, they stayed for ever. Each has a setting, `queue.dead-retention-days` and `webhooks.retention-days`, which starts from `QUEUE_DEAD_RETENTION_DAYS` and `WEBHOOKS_RETENTION_DAYS`. **The first run after the upgrade deletes what is older than 30 days**: set a longer time before you upgrade if you need older ones. `queue.purge` takes `deadOlderThanMs`; without it dead jobs stay, as before.
