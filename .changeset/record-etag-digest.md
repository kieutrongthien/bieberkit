---
'@bieberkit/http': patch
'@bieberkit/data': patch
---

The ETag of one record is `W/"<version>-<digest of the answer>"` in the place of `W/"<version>"` (API-08). Before, a caller who lost the right to a field still got a 304 for the copy that had it. `If-Match` takes the new tag, the old one and a bare version, so a client that sends back what it read changes nothing. A client that cut the version out of the tag reads `version` of the record instead.
