---
'@bieberkit/core': minor
'@bieberkit/server': minor
'@bieberkit/testing': minor
'@bieberkit/plugin-media': minor
---

The options of the media library are settings of the group `media`: the largest file, the allowed types, the quota of a tenant, the hours that a file may wait for its upload, the widths and format of the copies of pictures, and the record of private downloads. The variables `MEDIA_*` hold until an administrator stores a value, so a project that exists changes nothing.

A service of a plugin reads its options through the new framework service `settingReader`, which the server and `createTestApp` register; `createTestApp` takes `settingValues` for a test. `readSetting` now throws what the container refuses for any reason other than a service that is not registered. A `json` setting that is a list can give `values`.
