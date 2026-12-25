---
'@bieberkit/admin-antd': patch
---

The lines of a record stay after a move of its state from the form (UI-13, MOD-09). The answer of a move holds no lines, and the form took that for a record without any: "Discard" emptied the table, and the next save deleted the lines. The fields that the move changed are shown at once, and what was typed and not saved stays.
