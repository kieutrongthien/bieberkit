---
'@bieberkit/storage': minor
'@bieberkit/http': minor
'@bieberkit/server': minor
'create-bieberkit': patch
---

Uploads work on the local disk, the default one (S-01, S-04, ADR 0044). Before, every upload from the admin failed with `STORAGE_SIGNING_UNSUPPORTED`, and a public file had no address.

- The local disk signs its URLs, and the web role answers them at `/api/v1/_storage`. No setting is needed; the signature uses a key derived from `APP_KEY`.
- `@bieberkit/storage/flydrive` has `createLocalFiles()`.
- `@bieberkit/http`: `mount` takes `bytes: { limit }`, for a handler that takes and gives files as streams.
- A proxy in front of the server must pass `PUT /api/v1/_storage/…` with a body of up to 25 MB.

**Upgrading a project:** the `Dockerfile` of an existing project did not make the folders of the volumes, so in production the process could not write to a new `storage` or `data` volume. Add before `USER node`:

```dockerfile
RUN mkdir -p storage data && chown node:node storage data
```

A volume that exists keeps its owner: `chown -R 1000:1000` it once.
