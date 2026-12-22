---
'@bieberkit/cache': patch
---

The `file` cache driver starts empty at each start. Its tag generations are in memory while its values are on the disk, so after a restart a flush (a setting that an administrator changed, for example) could make an old value readable again and serve it until its TTL ended. With `CACHE_DRIVER=redis` nothing changes.
