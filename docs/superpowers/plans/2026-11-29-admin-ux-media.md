<!--
  BieberKit

  @file        docs/superpowers/plans/2026-11-29-admin-ux-media.md
  @description Implementation plan of slice 6 of the admin UX overhaul: the media library.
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

# Admin UX, slice 6: Media

- Status: Done on 2026-11-29

**Goal:** the library shows pictures as pictures, takes files dropped anywhere on it, and acts on many files at once.

**Spec:** `docs/modules/admin-ux.md`: R2 to R7, the row Media of "Screens" and "Backend" 2. UI-31, UI-39, UI-40.

## The address of a thumbnail ("Backend" 2)

The plan chooses a call for many files over a field of the list: `GET /api/v1/media/media/thumbnails?ids=a,b` (at most 100, `media.read`) answers `{ data: [{ id, url, expiresAt }] }` for the ready pictures of the tenant among them, each its smallest copy or itself. A field would sign an address for every picture of every list, also for a caller that draws none, and would write the entry of a private download (OPS-04) for a list that nobody looked at. A grid of 20 is one call instead of 20, with one query for the rows.

## Global constraints

- Changes of shared parts are additions. No change of permissions or tenant rules: the new call asks `media.read` as the address of one file does.
- en, vi and zh for every new text. The checksum, the type and the id are in "Technical details".
- Only the tests of what changed run; of the end-to-end tests, only UI-31.

## Review focus

- A file of another tenant, one that is not ready and one that is no picture get no thumbnail, and the others still do.
- A private thumbnail is audited when downloads are (OPS-04).
- A file that is refused or fails does not stop the others, and says why.
- The grid is reached by keyboard: each file is a button with its name, and its box of choice names it.

## Tasks

- [x] **1. Thumbnails.** Service `thumbnails(ids, contentUrl)` and the route; tests in `plugins/media/src/index.test.ts` on three databases; the manifest.
- [x] **2. Library.** Folders as a side column; a grid and a list; filters in `FilterBar`; files dropped anywhere or chosen with `FileDrop`, each with its progress; a choice of files to move or delete, with the answer for each; empty, loading and error states.
- [x] **3. Detail.** Preview, alternative text first, facts in words, actions that ask first, "Technical details".
- [x] **4. Verify:** unit tests, static checks, UI-31 with a check that no code is text, screenshots looked at, spec, changeset.
