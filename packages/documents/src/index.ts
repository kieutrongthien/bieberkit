/**
 * BieberKit
 *
 * @file        packages/documents/src/index.ts
 * @description The entry of @bieberkit/documents: printable documents that a module declares, rendered to PDF in the worker as the person who asked.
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

export { defineDocument } from './define.ts';
export type { DocumentDef, DocumentFont } from './define.ts';
export type { DocumentRenderer, RenderTask, TemplateHelpers } from './contract.ts';
export { createDocuments } from './documents.ts';
export type { Documents, DocumentsOptions } from './documents.ts';
export { MAX_FILE_BYTES, MOST_PENDING, pruneRenders } from './engine.ts';
export type { Limit, PruneInput } from './engine.ts';
export { DOCUMENTS_PATH, LINK_MS } from './routes.ts';
export { DEFAULT_RETENTION_HOURS, documentsLimits, documentsRetentionHours, documentsSettings } from './settings.ts';
export { DOCUMENTS_PLUGIN, documentEntities, documentsMigrationSteps, RENDER_TABLE } from './tables.ts';

/** npm name of this package. */
export const packageName: string = '@bieberkit/documents';
