---
'@bieberkit/data': patch
---

`processOnce` throws a unique violation that comes from the handler, so the event is delivered again (MOD-18). Before, it took any unique violation for "this event was already handled": it answered `false`, rolled the handler back, and the event was lost.
