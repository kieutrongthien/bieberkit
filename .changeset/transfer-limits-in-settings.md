---
'@bieberkit/transfer': minor
'@bieberkit/server': minor
'@bieberkit/testing': minor
---

The limits of imports and exports are settings of the group `transfer`: the most rows, the largest file of an import and how long the files are kept. `TRANSFER_MAX_ROWS`, `TRANSFER_MAX_FILE_MB` and `TRANSFER_RETENTION_HOURS` hold until an administrator stores a value, so a project that exists changes nothing. `createTransfers` takes each limit as a number or as a function that is asked at each use, and `transferLimits(reader)` gives the three from the settings.
