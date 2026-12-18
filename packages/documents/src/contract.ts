/**
 * BieberKit
 *
 * @file        packages/documents/src/contract.ts
 * @description What the package asks of a renderer, and what a template is given (MOD-14, DOC-05).
 * @author      Bieber Kieu <kieutrongthien@gmail.com>
 * @copyright   Copyright (c) 2026 Bieber Kieu
 * @license     Apache-2.0
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import type { DocumentFont } from './define.ts';

/** What a renderer is asked to print. It is plain data, so that it can be copied to a thread. */
export interface RenderTask {
  /** The name of the document, such as `sales.invoice`. */
  readonly document: string;
  /** The file of the template. */
  readonly template: URL;
  /** The record, as the person who asked may read it. */
  readonly data: Readonly<Record<string, unknown>>;
  /** The language that the person asked for, such as `vi`. */
  readonly language: string;
  /** Fonts of the document, besides those of the renderer. */
  readonly fonts?: readonly DocumentFont[];
}

/** Makes a PDF. `@bieberkit/documents/react-pdf` makes one that runs on a thread of a Q-09 pool. */
export interface DocumentRenderer {
  /** Throws a `BkError` with `DOCUMENT_RENDER_FAILED` or `DOCUMENT_GLYPH_MISSING`. */
  render(task: RenderTask): Promise<Uint8Array>;
}

/** What a template gets besides the record. */
export interface TemplateHelpers {
  readonly language: string;
  /** The family of the bundled font. */
  readonly fontFamily: string;
}
