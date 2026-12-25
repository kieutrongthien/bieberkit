---
'@bieberkit/http': patch
---

A save of the lines of a record that has more than 200 of them answers 409 `HTTP_INLINE_TOO_MANY` and changes nothing (MOD-09). Before, an answer showed the first 200 lines, and a form that sent them back deleted the others. A save without the collection works as before.
