---
'@bieberkit/plugin-settings': patch
---

A setting that is read while the caller holds a transaction is read in that transaction. Before, the read asked for another connection and, on SQLite, never answered. Nothing of a project changes.
