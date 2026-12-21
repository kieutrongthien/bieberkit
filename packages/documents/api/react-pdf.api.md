<!--
  BieberKit

  @file        packages/documents/api/react-pdf.api.md
  @description API report of @bieberkit/documents: its public surface, checked in CI and reviewed in pull requests.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @generated   pnpm api:update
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

# API report: @bieberkit/documents

Generated from the built declaration files by `pnpm api:update`. Do not edit by hand. A change here is a change to the public API and needs a changeset (spec section 22.3).

```ts
import { Logger } from "@bieberkit/core";
import { WorkerPool } from "@bieberkit/queue";
import { a as DocumentFont, t as DocumentRenderer } from "./contract-Dpg7bTPU.js";
export declare const DEFAULT_FONT = "Noto Sans";
export interface ReactPdfOptions {
  readonly pool: WorkerPool;
  readonly logger?: Logger;
  readonly fonts?: readonly DocumentFont[];
  readonly timeoutMs?: number;
}
export declare function createReactPdf(options: ReactPdfOptions): DocumentRenderer;
```
