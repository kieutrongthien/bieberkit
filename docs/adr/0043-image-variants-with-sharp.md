<!--
  BieberKit

  @file        docs/adr/0043-image-variants-with-sharp.md
  @description Decision record: image variants are made with sharp, which a project installs itself, because its libvips is under the LGPL.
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

# 0043. Image variants with sharp, installed by the project

- Status: Accepted
- Accepted: 2026-11-28, by the maintainer, who was asked about the license and approved it.
- Date: 2026-11-28
- Deciders: Bieber Kieu
- Requirements: SEO-08, P9, spec section 3 (licenses)

## Context

SEO-08 asks for copies of a picture in declared widths, in WebP or AVIF, made in the worker. `sharp` (Apache-2.0, maintained by Lovell Fuller) is the library of Node.js for this. It installs prebuilt libvips from `@img/sharp-libvips-*`, which is under `LGPL-3.0-or-later`. The spec does not allow copyleft dependencies in core.

## Options

| Option                                                                    | For                                                                                                                          | Against                                                  |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| A. `sharp` is an optional peer; a project that wants variants installs it | The framework depends on nothing copyleft; a project that wants no variants installs no libvips; the choice is the project's | One more step for a project that wants them              |
| B. `sharp` as a dependency of `media`                                     | Works without a step                                                                                                         | Every project installs LGPL code; against spec section 3 |
| C. A pure JavaScript or WebAssembly codec                                 | No LGPL                                                                                                                      | Slow, less maintained, no AVIF of good quality           |
| D. Leave SEO-08 out                                                       | Nothing to decide                                                                                                            | A public site needs responsive pictures                  |

## Decision

A. The contract `ImageTransformer` is in `@bieberkit/storage`, and its adapter is `@bieberkit/storage/images-sharp`, which loads `sharp` only when it is first used. `sharp` is an optional peer of `storage` and `media`, and a development dependency for their tests; it is on the list of driver libraries (PKG-03). It has no install script, so no build is allowed for it.

## Evidence

A project made of the packed packages, outside the repository: with `sharp` in its dependencies the adapter reads a picture; without it nothing of libvips is installed and the call is `STORAGE_IMAGES_NOT_INSTALLED`.

## Consequences

- Easier: the framework stays free of copyleft code.
- Harder: `MEDIA_IMAGE_WIDTHS` without `sharp` fails in the job, with the fix in its message, and not at start.
- A project that distributes its server image carries libvips under the LGPL, and answers for that.

## Spec changes

- Section 3: a driver that a project installs itself, as an optional peer, is not part of core.
- SEO-08: the variants need `sharp`.
