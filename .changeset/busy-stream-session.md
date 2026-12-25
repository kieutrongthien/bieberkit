---
'@bieberkit/http': patch
---

A realtime stream asks for its session every 25 seconds on a busy stream too (RT-01). Before, a stream that got a signal more often than that was never checked, and stayed open after the sign out.
