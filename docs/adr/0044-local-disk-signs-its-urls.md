<!--
  BieberKit

  @file        docs/adr/0044-local-disk-signs-its-urls.md
  @description Decision record: the local disk signs its own URLs and the web role answers them, so an upload from a browser works on it as on S3.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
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

# 0044. The local disk signs its own URLs

- Status: Proposed
- Date: 2026-11-28
- Deciders: Bieber Kieu
- Requirements: S-01, S-03, S-04, S-05, S-06, MED-02, SEC-01

## Context

`local` is the default disk, and production on one server may use it (S-04). It could not sign a URL, and the upload of the admin is a signed URL (S-01), so in a new project no file could be uploaded: the media library and every file field failed. A public file on it had no address either (`STORAGE_PUBLIC_UNSUPPORTED`), so it could not be shown.

## Options

| Option                                                     | For                                                                                                                                 | Against                                                                                                 |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| A. The local disk signs, and the web role answers the URLs | The flow of S3, so `media`, the file fields, the image variants and the code of a project need nothing; public files get an address | The API takes and serves bytes on this disk, through a new surface that has to be safe                  |
| B. An upload route in `media` that uses the session        | No signature of our own                                                                                                             | A second flow in the client and the plugin (P1); only for `media`; public files stay without an address |
| C. Require S3 or MinIO in development                      | Nothing to write                                                                                                                    | A new project does not work without another service, and S-04 means little                              |

## Decision

A. `createLocalFiles` of `@bieberkit/storage/flydrive` gives the storage and a handler, which the web role mounts at `/api/v1/_storage`. The URLs are paths, so they are of the origin of the API, the admin and the site.

- The signature is HMAC-SHA256 with a key derived from `APP_KEY`, over the method, the key of the file, the expiry, the content type, the size and the download name.
- A path is `private/…` or `public/…` that passes `checkPath`. `public/` is read without a signature (S-05); `private/` never.
- An upload is streamed, must be of the signed size and type, and writes once: with a file at either prefix it is `409`, so a URL cannot replace what was confirmed.
- A file is read with `nosniff` and `Content-Security-Policy: sandbox; default-src 'none'`; only raster pictures are shown inline.
- The tenant is part of the signed key, and only the server signs, after it checked the permission.
- `@bieberkit/http` has `mount({ bytes: { limit } })`: the body as a stream of at most `limit` bytes, through the same stages as every route.

## Evidence

`storage/src/adapters/flydrive/local.test.ts` (each refusal above), `http/src/mount.test.ts` (bytes, the limit, the stages of the pipeline), `server/src/local-storage.test.ts` (2 MB over HTTP into a booted project) and the UI-31 cases of `e2e/base-screens.spec.ts`.

## Consequences

- Easier: a new project takes files with no other service.
- Harder: on this disk the web role carries the bytes. Like any signed URL, one that leaks works until it expires.
- A change of `APP_KEY` ends the URLs that are out; they live five minutes.
- An upload has ten minutes to arrive, and not the 30 s of a call of the API (API-05).
- Use S3 for more than one server (S-04).

## Spec changes

S-01, S-04 and MED-02.
