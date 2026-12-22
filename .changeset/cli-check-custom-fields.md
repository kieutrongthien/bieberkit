---
'bieberkit': patch
---

`bieberkit check custom-fields` warns for each entity that opts in to custom fields with no `read` permission, because whoever reads the record then reads the values. It is a warning, so the check still passes. Pass `read` to `customFields({ entity, read })` to close it.
