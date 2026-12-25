---
'@bieberkit/data': patch
'@bieberkit/http': patch
---

The search of a list (`q`) finds `_`, `%` and `\` as the characters that they are, so `nguyen_v` finds `nguyen_van` (UI-11). Before, the signs were left out of the text. A filter of the data layer has `$startsWith`, which takes a text as it is and reads the index as `$like` does.
