---
'@bieberkit/http': patch
---

The `current` record of a 412 `DATA_VERSION_STALE` has only the fields that the caller may read, and only `id` and `version` for a caller who may not read the record (AUTHZ-02, AUTHZ-03). Before, a person who could update an entity and not read one of its fields was told the value of it by a stale save.
