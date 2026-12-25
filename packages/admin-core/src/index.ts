/**
 * BieberKit
 *
 * @file        packages/admin-core/src/index.ts
 * @description Public entry point of @bieberkit/admin-core.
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

// Public API of @bieberkit/admin-core: headless, with no dependency (ADR 0025), and nothing of one plugin (UI-34). The screens are in an adapter such as @bieberkit/admin-antd (UI-10).

/** npm name of this package. */
export const packageName = '@bieberkit/admin-core';

export { AdminApiError, createAdminClient } from './client.ts';
export type { AdminClient, AdminClientOptions, FieldProblem, RequestInput } from './client.ts';
export { defineAdminPlugin, shortNameOf } from './part.ts';
export { mergeLooks, readLook } from './look.ts';
export type { Look, LookReader } from './look.ts';
export type {
  AdminPart,
  AdminPartInput,
  AdminView,
  Contribution,
  GateState,
  Load,
  MenuContribution,
  NameResolver,
  PageContribution,
  Texts,
} from './part.ts';
export { allowed, composeAdmin, gatesFor, messageProblems } from './compose.ts';
export type { AdminProblem, AdminRegistry, Owned } from './compose.ts';
export {
  fillText,
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  languageName,
  LOCALES,
  localeOf,
  loadMessages,
  translator,
} from './i18n.ts';
export { en as ENGLISH } from './messages/en.ts';
export type { Dictionary, Locale, MessageKey } from './i18n.ts';
export {
  allows,
  bodyOf,
  columnsOf,
  formFieldsOf,
  includeOf,
  initialValues,
  labelOf,
  listFields,
  relationLabel,
  titleOf,
  viewedOnly,
} from './screens.ts';
export type {
  BulkOperation,
  BulkResult,
  ListParams,
  Meta,
  MetaEntity,
  MetaField,
  MetaInline,
  MetaLabel,
  MetaTransition,
  When,
  Page,
  Row,
  SessionUser,
} from './types.ts';
export { keysOf, openSignals, openSignalsFor } from './realtime.ts';
export type { Signal, SignalOptions, SignalStream, SignalStreamConstructor } from './realtime.ts';
export { backoffMs, chunkReload, connection, isChunkError, isNetworkFailure, shouldRetry } from './resilience.ts';
export type { Connection, ConnectionEvent } from './resilience.ts';
export { clearDraft, draftKey, isDirty, loadDraft, loadDraftRecord, reapply, saveDraft } from './drafts.ts';
export type { DraftRecord } from './drafts.ts';
export type { Conflict, DraftStorage } from './drafts.ts';
export { shortcutOf } from './shortcuts.ts';
export type { KeyPress, Shortcut } from './shortcuts.ts';
export { dedupe, errorReport, ratingOf, routeShape, sampled, vitalReport } from './reporting.ts';
export type { ErrorReport, Vital, VitalReport } from './reporting.ts';
export { askDocument, cancelDocument, documentProblem, listDocuments, readDocument } from './documents.ts';
export type { DocumentAnswer, PrintableDocument, PrintedFile } from './documents.ts';
export { readBulkJob } from './bulk-job.ts';
export type { BulkJobAnswer } from './bulk-job.ts';
export { codeText, errorText } from './error-text.ts';
export { askExport, cancelExport, exportProblem, MOST_CHOSEN, pollDelay, readExport } from './transfers.ts';
export {
  checkImport,
  importFileProblem,
  importProblem,
  importStep,
  missingColumns,
  openImport,
  readImport,
  readImportRights,
  removeImport,
  runImport,
  sendImport,
  templateAddress,
} from './imports.ts';
export type {
  ImportColumnRight,
  ImportPolicy,
  ImportProblemRow,
  ImportRights,
  ImportState,
  ImportStep,
  ImportView,
} from './imports.ts';
export type { ExportAnswer, ExportAsked, ExportedFile, ExportFormat } from './transfers.ts';
export {
  bulkSummary,
  csvOf,
  dayFilters,
  deleteView,
  exportPages,
  filterParams,
  filterFault,
  filterProblem,
  lastPage,
  loadViews,
  MAX_DEPTH,
  MAX_SEARCH,
  operatorsOf,
  PAGE_SIZES,
  sameView,
  shouldVirtualize,
  saveView,
  viewFromSearch,
  viewsKey,
  viewToSearch,
  withFilters,
} from './lists.ts';
export type { BulkOutcome, CsvColumn, Filter, FilterFault, FilterOperator, SavedView } from './lists.ts';
export {
  commonTransitions,
  inputFieldsOf,
  patchRow,
  stateKeyOf,
  transitionPatch,
  transitionsFor,
} from './transitions.ts';
export { problemOf } from './validation.ts';
export { conditionalFields, evaluateWhen, isUnset, statesOf, visibleValues } from './when.ts';
export type { FieldStates } from './when.ts';
export type { ValueProblem } from './validation.ts';
export { prefillOf, readOnlyOf, relatedDefaults, relatedFilter, relatedOf } from './related.ts';
export type { Related } from './related.ts';
export {
  editableInline,
  initialLines,
  lineProblems,
  linesBody,
  linesChanged,
  MAX_LINES,
  newLine,
  reapplyLines,
} from './inline.ts';
export type { Line, LineConflict } from './inline.ts';
export { labelText } from './labels.ts';
export { cursorOf, firstPage, listOf, nextPage, previousPage, queryOf } from './cursor.ts';
export type { CursorPages, ListAnswer } from './cursor.ts';
export { adminSection, BUILTIN_MENU_GROUPS, parseAdminSettings, readAdminSettings } from './settings.ts';
export type { AdminSettings, BrandSettings, MenuGroupSettings } from './settings.ts';
export { currentEntry, DEFAULT_MENU, menuOf, searchMenu } from './menu.ts';
export type { MenuEntry, MenuGroup, MenuPage } from './menu.ts';
