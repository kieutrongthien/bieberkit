---
'@bieberkit/storage': patch
---

The local disk answers a `Range` of a file: `206` with `Content-Range` for `bytes=a-b`, `bytes=a-` and `bytes=-n`, and `416` for a range that starts past the end. Every answer says `Accept-Ranges: bytes`. The route `/api/v1/_storage/...` used to answer the whole file with `200` whatever the `Range`, so a `<video>` of the admin could not be sought on the local disk (S-07). A header that cannot be read, several ranges and a request with `If-Range` still get the whole file. An S3 disk is read at the bucket and is not changed.
