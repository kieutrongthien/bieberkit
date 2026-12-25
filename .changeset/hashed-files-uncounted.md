---
'@bieberkit/http': patch
---

A file of the admin with a hash in its name does not count for the 1,200 requests a minute of an address (SEC-10). Before, some 30 opened screens in a minute from one office were enough for a 429, and the screen did not load. The page, the API and a name that is not a file still count. A handler that is given to `mount` or `fallback` can leave out requests of its own with `uncounted`.
