---
'@bieberkit/http': patch
---

The aggregate route refuses a filter by a field that the caller may not read, with 403, as the list does (AUTHZ-03). Before, the count of a filter told what the field held.
