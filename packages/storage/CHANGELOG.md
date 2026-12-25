<!--
  BieberKit

  @file        packages/storage/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/storage.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @generated   pnpm changeset version (license header normalized)
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# @bieberkit/storage

## 1.2.0

### Minor Changes

- a335dae: `GET /api/v1/media/media/:id/content`, the route that streams a file for a disk that cannot sign URLs, answers a `Range` with `206` and `Content-Range`, and `416` past the end of the file, so a video can be sought (S-07). A download is audited once, when a read starts at the first byte, and not at each seek. `@bieberkit/storage` exports `byteRangeOf(header, size)` and the type `ByteRange`, which the local disk and this route share.

### Patch Changes

- e692a8b: `confirmUpload` deletes a file only when the policy refuses its size, its type or its content (S-02). An error of the disk, such as a connection that dropped, is thrown as it is and the file stays, so the upload can be confirmed again. Before, any error deleted the file and answered `STORAGE_UPLOAD_REJECTED`.
- 4732da8: The local disk answers a `Range` of a file: `206` with `Content-Range` for `bytes=a-b`, `bytes=a-` and `bytes=-n`, and `416` for a range that starts past the end. Every answer says `Accept-Ranges: bytes`. The route `/api/v1/_storage/...` used to answer the whole file with `200` whatever the `Range`, so a `<video>` of the admin could not be sought on the local disk (S-07). A header that cannot be read, several ranges and a request with `If-Range` still get the whole file. An S3 disk is read at the bucket and is not changed.
- Updated dependencies [05adaf5]
- Updated dependencies [439fa00]
- Updated dependencies [b0e8364]
- Updated dependencies [38c2462]
- Updated dependencies [53399cd]
- Updated dependencies [b703703]
- Updated dependencies [467167c]
- Updated dependencies [21fdcd2]
  - @bieberkit/data@1.2.0
  - @bieberkit/core@1.2.0

## 1.1.0

### Patch Changes

- Updated dependencies [7769a79]
- Updated dependencies [24c5dfd]
  - @bieberkit/data@1.1.0
  - @bieberkit/core@1.1.0

## 1.0.0

### Patch Changes

- @bieberkit/core@1.0.0
  - @bieberkit/data@1.0.0

## 0.7.2

### Patch Changes

- Updated dependencies [f727da9]
  - @bieberkit/core@0.7.2
  - @bieberkit/data@0.7.2

## 0.7.1

### Patch Changes

- @bieberkit/core@0.7.1
  - @bieberkit/data@0.7.1

## 0.7.0

### Minor Changes

- 851ac21: `@bieberkit/storage` exports `attachmentOf(filename)`, and the signed download URL of the S3 disk and the local disk write the header with it. A plain name gives the same header as before; a name with a quote, a backslash, a semicolon, a percent sign, a control character or a letter outside ASCII gets an ASCII fallback and the real name in `filename*` (RFC 6266). The media plugin already refuses such names when a file is made, so nothing that it stores changes; the helper protects a caller that passes a name of its own.

### Patch Changes

- Updated dependencies [0e54351]
- Updated dependencies [f3c55fb]
- Updated dependencies [601a1ad]
- Updated dependencies [156fd37]
- Updated dependencies [1477a26]
- Updated dependencies [e93728e]
  - @bieberkit/core@0.7.0
  - @bieberkit/data@0.7.0

## 0.6.1

### Patch Changes

- @bieberkit/core@0.6.1
  - @bieberkit/data@0.6.1

## 0.6.0

### Patch Changes

- Updated dependencies [4958f26]
- Updated dependencies [594f5db]
- Updated dependencies [ab624de]
- Updated dependencies [f1811d7]
  - @bieberkit/core@0.6.0
  - @bieberkit/data@0.6.0

## 0.5.0

### Minor Changes

- 6c78e87: Image variants (SEO-08, ADR 0043).

  - Set `MEDIA_IMAGE_WIDTHS` and add `sharp` to the server: the worker copies each uploaded PNG, JPEG, WebP or AVIF in the widths that are narrower than it. `GET /api/v1/media/media/:id/url?width=` serves a copy that was made.
  - A media file has `width`, `height` and `variants`.
  - `@bieberkit/storage` has the `ImageTransformer` contract and the adapter `@bieberkit/storage/images-sharp`; `sharp` is an optional peer.
  - `@bieberkit/site-kit` has `responsiveImage()` for `srcset`, `width`, `height` and lazy loading.

  **Upgrading:** `bk_media` has three new nullable columns. Run `bieberkit migrate:make` and `bieberkit migrate`.

- 71e990a: Uploads work on the local disk, the default one (S-01, S-04, ADR 0044). Before, every upload from the admin failed with `STORAGE_SIGNING_UNSUPPORTED`, and a public file had no address.

  - The local disk signs its URLs, and the web role answers them at `/api/v1/_storage`. No setting is needed; the signature uses a key derived from `APP_KEY`.
  - `@bieberkit/storage/flydrive` has `createLocalFiles()`.
  - `@bieberkit/http`: `mount` takes `bytes: { limit }`, for a handler that takes and gives files as streams.
  - A proxy in front of the server must pass `PUT /api/v1/_storage/…` with a body of up to 25 MB.

  **Upgrading a project:** the `Dockerfile` of an existing project did not make the folders of the volumes, so in production the process could not write to a new `storage` or `data` volume. Add before `USER node`:

  ```dockerfile
  RUN mkdir -p storage data && chown node:node storage data
  ```

  A volume that exists keeps its owner: `chown -R 1000:1000` it once.

- 2b54cc2: `put` takes `maxBytes`, the limit of one write in the place of `policy.maxBytes`, as `signedUploadUrl` does for an upload.
- e73b6ee: - `MEDIA_MAX_SIZE_MB` above 25 now works. The storage held every upload to its own 25 MB, so a larger value had no effect: the upload was refused with `STORAGE_TOO_LARGE`. `signedUploadUrl` and `confirmUpload` take `maxBytes` for a caller with a limit of its own, and `@bieberkit/storage` exports `MAX_UPLOAD_BYTES` (5 GB).
  - `MEDIA_ALLOWED_TYPES` with a type that the storage cannot check, such as `image/svg+xml` or `audio/wav`, now stops the boot and names the types that work. Before, the upload failed later with `STORAGE_TYPE_NOT_ALLOWED`.

### Patch Changes

- Updated dependencies [d20625f]
- Updated dependencies [a7b0273]
- Updated dependencies [ecc1d57]
- Updated dependencies [ce133b2]
- Updated dependencies [562c0e7]
- Updated dependencies [2eec295]
- Updated dependencies [cf14a97]
- Updated dependencies [6e4bb6f]
- Updated dependencies [b221f35]
- Updated dependencies [3e2d50f]
- Updated dependencies [5f16191]
- Updated dependencies [ca146f4]
- Updated dependencies [f3bc2e0]
- Updated dependencies [e7372de]
- Updated dependencies [b92dab3]
- Updated dependencies [bfcc1db]
  - @bieberkit/data@0.5.0
  - @bieberkit/core@0.5.0

## 0.4.1

### Patch Changes

- @bieberkit/core@0.4.1
  - @bieberkit/data@0.4.1

## 0.4.0

### Patch Changes

- Updated dependencies [e9e15e8]
  - @bieberkit/core@0.4.0
  - @bieberkit/data@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [b7300dc]
- Updated dependencies [88a425e]
- Updated dependencies [34f5f66]
- Updated dependencies [20908d4]
- Updated dependencies [288b6b4]
- Updated dependencies [bf916e3]
- Updated dependencies [16b7239]
- Updated dependencies [7c9da65]
- Updated dependencies [301f5ab]
- Updated dependencies [28782a9]
- Updated dependencies [3bdd7f9]
- Updated dependencies [1aa0d82]
- Updated dependencies [0089e52]
  - @bieberkit/data@0.3.0
  - @bieberkit/core@0.3.0

## 0.2.0

### Patch Changes

- @bieberkit/core@0.2.0
  - @bieberkit/data@0.2.0
