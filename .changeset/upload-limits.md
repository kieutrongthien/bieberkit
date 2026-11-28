---
'@bieberkit/storage': minor
'@bieberkit/server': patch
'@bieberkit/plugin-media': patch
'create-bieberkit': patch
---

- `MEDIA_MAX_SIZE_MB` above 25 now works. The storage held every upload to its own 25 MB, so a larger value had no effect: the upload was refused with `STORAGE_TOO_LARGE`. `signedUploadUrl` and `confirmUpload` take `maxBytes` for a caller with a limit of its own, and `@bieberkit/storage` exports `MAX_UPLOAD_BYTES` (5 GB).
- `MEDIA_ALLOWED_TYPES` with a type that the storage cannot check, such as `image/svg+xml` or `audio/wav`, now stops the boot and names the types that work. Before, the upload failed later with `STORAGE_TYPE_NOT_ALLOWED`.
