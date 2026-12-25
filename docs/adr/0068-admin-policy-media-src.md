<!--
  BieberKit

  @file        docs/adr/0068-admin-policy-media-src.md
  @description ADR 0068: the policy of the admin lets a video or a sound play from its own origin and from the origin of the bucket (SEC-01, UI-11).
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

# 0068. The policy of the admin allows media from its own origin and from the bucket

- Status: Proposed
- Date: 2026-12-23
- Deciders: Bieber Kieu
- Requirements: SEC-01, UI-11, MED-02, S-05, ADR 0036, ADR 0044

## Context

The policy of the admin starts from `default-src 'none'` and names each directive that it needs. It has `img-src` and `connect-src`, and no `media-src`, so a `<video>` or an `<audio>` that the admin draws is refused by the browser, whatever its address: a file field or a screen of a project that plays an uploaded video does not play it. The two places that a media file comes from are the origin of the API (the local disk signs its own URLs and serves them under `/api/v1/_storage`, ADR 0044) and the origin of the bucket (a signed read URL of an S3 disk, ADR 0036).

## Options

| Option                                                                      | For                                                                                   | Against                                                                             |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| A. `media-src 'self'`, and the origin of the bucket where `img-src` has it  | Plays what the admin already shows as a picture; one more directive; no script rights | One more place where the origin of the bucket is written                            |
| B. Nothing: a project that plays a file serves it through a link that opens | No change of the policy                                                               | The admin cannot play a file of its own library; every project solves it again (P1) |
| C. `media-src *`, `blob:` or `data:`                                        | Anything plays                                                                        | Any origin can be loaded; ruled out by SEC-01                                       |

## Decision

A. `media-src 'self'` is in the policy of the admin, and `policyFor(storage)` adds the origin of the bucket to it, in the same three places as `connect-src` and `img-src` (ADR 0036, item 4). No other directive changes. `media-src` takes no script and no style: it only lets an element load a video or a sound.

## Consequences

- A `<video>` or an `<audio>` plays a file of the local disk and of an S3 disk in the admin.
- The browser test still fails on any violation of the policy.
- Not changed by this decision: the local disk answered a file whole, without byte ranges, so a player could not seek in a long video. S-07 gave it byte ranges.

## Spec changes

- `docs/modules/admin.md`, section "The policy of the admin": the policy lists `media-src 'self'`.
- SEC-01 needs no change: it does not list the directives.

## Follow-ups

- Done: byte ranges (`206`) on the local disk, for seeking in a video (S-07).
