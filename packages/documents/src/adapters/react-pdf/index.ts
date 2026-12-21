/**
 * BieberKit
 *
 * @file        packages/documents/src/adapters/react-pdf/index.ts
 * @description The renderer of PDF documents with react-pdf: a task that a thread of the Q-09 pool runs, with Noto Sans bundled for Latin and Vietnamese (MOD-14, DOC-05).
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

import { createRequire } from 'node:module';
import { BkError } from '@bieberkit/core';
import type { Logger } from '@bieberkit/core';
import type { WorkerPool } from '@bieberkit/queue';
import type { DocumentRenderer, RenderTask } from '../../contract.ts';
import type { DocumentFont } from '../../define.ts';
import type { TaskFont, TaskInput } from './render-task.ts';

/** The family of the bundled font. A template sets `fontFamily` to it. */
export const DEFAULT_FONT = 'Noto Sans';

/** A render that takes longer than this ends, and its thread with it. */
const DEFAULT_TIMEOUT_MS = 60_000;

const TASK = new URL(import.meta.url.endsWith('.ts') ? './render-task.ts' : './render-task.js', import.meta.url);
const FONTS = new URL('./fonts/', import.meta.url);

export interface ReactPdfOptions {
  /** The threads that do the work, so that a render blocks nothing else. The caller closes the pool. */
  readonly pool: WorkerPool;
  /** Where the detail of a failure goes: what the caller reads is its code. */
  readonly logger?: Logger;
  /** Fonts of the project, besides the bundled Noto Sans. A script that Noto Sans lacks, such as Chinese, needs one. */
  readonly fonts?: readonly DocumentFont[];
  /** Defaults to 60 seconds. */
  readonly timeoutMs?: number;
}

const failure = (code: string, message: string, fix: string): BkError => new BkError(message, { code, fix });

/** The name that a task gave its error, which is all that crosses from a thread. */
const causeName = (error: unknown): string | undefined => {
  const cause: unknown = typeof error === 'object' && error !== null ? Reflect.get(error, 'cause') : undefined;
  const name: unknown = typeof cause === 'object' && cause !== null ? Reflect.get(cause, 'name') : undefined;
  return typeof name === 'string' ? name : undefined;
};

const taskFont = (font: DocumentFont): TaskFont => ({
  family: font.family,
  src: font.src.href,
  weight: font.weight ?? 400,
});

export function createReactPdf(options: ReactPdfOptions): DocumentRenderer {
  // The thread loads react-pdf when it renders, so a project that lacks it would learn at its first document. It learns at the boot.
  try {
    createRequire(import.meta.url).resolve('@react-pdf/renderer');
  } catch {
    throw failure(
      'DOCUMENT_RENDERER_MISSING',
      'The package @react-pdf/renderer is not installed.',
      'Install @react-pdf/renderer and react, which are optional peers of @bieberkit/documents.',
    );
  }
  const bundled: TaskFont[] = [
    { family: DEFAULT_FONT, src: new URL('NotoSans-Regular.ttf', FONTS).href, weight: 400 },
    { family: DEFAULT_FONT, src: new URL('NotoSans-Bold.ttf', FONTS).href, weight: 700 },
    ...(options.fonts ?? []).map(taskFont),
  ];
  return {
    async render(task: RenderTask): Promise<Uint8Array> {
      const input: TaskInput = {
        template: task.template.href,
        data: task.data,
        language: task.language,
        fonts: [...bundled, ...(task.fonts ?? []).map(taskFont)],
        fontFamily: DEFAULT_FONT,
      };
      try {
        return await options.pool.run<Uint8Array>(TASK, input, { timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS });
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        const cause = error instanceof Error && error.cause instanceof Error ? error.cause : undefined;
        options.logger?.error('A document could not be rendered.', {
          document: task.document,
          reason,
          ...(cause?.stack === undefined ? {} : { stack: cause.stack }),
        });
        if (causeName(error) === 'DOCUMENT_GLYPH_MISSING') {
          throw failure(
            'DOCUMENT_GLYPH_MISSING',
            'The record has a character that no registered font can print.',
            'Register a font that has it: createReactPdf({ fonts }), or the fonts of the document.',
          );
        }
        throw failure(
          'DOCUMENT_RENDER_FAILED',
          'The document could not be rendered.',
          'Read the log of the worker for the error of the template.',
        );
      }
    },
  };
}
