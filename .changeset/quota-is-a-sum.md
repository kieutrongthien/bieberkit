---
'@bieberkit/plugin-media': patch
---

The database sums what a tenant holds for the media quota (MED-07). Before, each upload, the media screen and the home page read every file of the tenant into the memory of the server: with 100,000 files that took more than a second, and now takes about ten milliseconds. The check before an upload URL reads the primary database, so a replica that is behind cannot let two uploads pass the quota together.
