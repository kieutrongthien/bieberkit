---
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': patch
---

"Keep my changes on top of theirs" keeps the lines that another person added, changed or removed (UI-18, MOD-09). Before, the form sent only the lines that it had, so the line of the other person was deleted. The box of the conflict names the collections that differ and what both sides changed in a line. `@bieberkit/admin-core` exports `reapplyLines(inline, base, mine, theirs)`, the merge behind it.
