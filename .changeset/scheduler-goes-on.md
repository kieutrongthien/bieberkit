---
'@bieberkit/queue': patch
---

A schedule that cannot be dispatched does not stop the other schedules of the minute, and a tick that failed is tried again every second until its minute is over (Q-07). Before, one bad schedule stopped all that came after it, and a daily job was lost when the database was away for the second of its tick. `tick` throws `QUEUE_SCHEDULE_FAILED`, which names the schedules that failed, after it has tried them all.
