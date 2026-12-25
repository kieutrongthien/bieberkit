---
'@bieberkit/storage': minor
'@bieberkit/plugin-media': patch
---

`GET /api/v1/media/media/:id/content`, the route that streams a file for a disk that cannot sign URLs, answers a `Range` with `206` and `Content-Range`, and `416` past the end of the file, so a video can be sought (S-07). A download is audited once, when a read starts at the first byte, and not at each seek. `@bieberkit/storage` exports `byteRangeOf(header, size)` and the type `ByteRange`, which the local disk and this route share.
