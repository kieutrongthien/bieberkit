---
'@bieberkit/storage': minor
'@bieberkit/plugin-media': patch
---

<!--
  BieberKit

  @file        .changeset/storage-disposition.md
  @description Changeset: the name in the Content-Disposition of a download is written by attachmentOf, which keeps any name inside one value (SEC-23).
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

`@bieberkit/storage` exports `attachmentOf(filename)`, and the signed download URL of the S3 disk and the local disk write the header with it. A plain name gives the same header as before; a name with a quote, a backslash, a semicolon, a percent sign, a control character or a letter outside ASCII gets an ASCII fallback and the real name in `filename*` (RFC 6266). The media plugin already refuses such names when a file is made, so nothing that it stores changes; the helper protects a caller that passes a name of its own.
