<!--
  BieberKit

  @file        packages/admin-core/api/index.api.md
  @description API report of @bieberkit/admin-core: its public surface, checked in CI and reviewed in pull requests.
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

# API report: @bieberkit/admin-core

Generated from the built declaration files by `pnpm api:update`. Do not edit by hand. A change here is a change to the public API and needs a changeset (spec section 22.3).

```ts
type When = {
  readonly field: string;
  readonly eq: unknown;
} | {
  readonly field: string;
  readonly ne: unknown;
} | {
  readonly field: string;
  readonly in: readonly unknown[];
} | {
  readonly field: string;
  readonly set: boolean;
} | {
  readonly all: readonly When[];
} | {
  readonly any: readonly When[];
} | {
  readonly not: When;
};
interface MetaField {
  readonly key: string;
  readonly kind: string;
  readonly widget: string;
  readonly required: boolean;
  readonly readOnly: boolean;
  readonly filterable: boolean;
  readonly sortable: boolean;
  readonly pii?: boolean;
  readonly encrypted?: boolean;
  readonly default?: unknown;
  readonly declaredWidget?: string;
  readonly values?: readonly string[];
  readonly accept?: readonly string[];
  readonly currency?: string;
  readonly precision?: number;
  readonly scale?: number;
  readonly target?: {
    readonly entity: string;
    readonly path: string;
     readonly title?: string;
    readonly readable?: boolean;
  };
  readonly validation?: Readonly<Record<string, unknown>>;
  readonly visibleWhen?: When;
  readonly requiredWhen?: When;
}
interface MetaTransition {
  readonly name: string;
  readonly from: readonly string[];
  readonly to: string;
  readonly permission: string;
  readonly allowed: boolean;
  readonly path: string;
  readonly input?: Readonly<Record<string, unknown>>;
}
interface MetaInline {
  readonly name: string;
  readonly entity: string;
  readonly label: Readonly<Record<string, string>>;
  readonly title?: string;
  readonly fields: readonly MetaField[];
  readonly form: readonly string[];
  readonly can: Readonly<Record<"create" | "update" | "delete", boolean>>;
}
interface MetaEntity {
  readonly name: string;
  readonly path: string;
  readonly label: Readonly<Record<string, string>>;
  readonly operations: Readonly<Record<"list" | "get" | "create" | "update" | "delete", boolean>>;
  readonly can: Readonly<Record<"read" | "create" | "update" | "delete", boolean>>;
  readonly features?: readonly string[];
  readonly inline?: readonly MetaInline[];
  readonly searchable?: readonly string[];
  readonly transitions?: readonly MetaTransition[];
  readonly softDelete: boolean;
  readonly tenant: boolean;
  readonly title?: string;
  readonly icon?: string;
  readonly list: readonly string[];
  readonly form: readonly string[];
  readonly fields: readonly MetaField[];
}
type MetaLabel = Readonly<Record<string, string>>;
interface Meta {
  readonly schemaVersion: number;
  readonly entities: readonly MetaEntity[];
  readonly permissions: readonly string[];
  readonly realtime?: boolean;
}
type Row = Readonly<Record<string, unknown>>;
interface Page {
  readonly rows: readonly Row[];
  readonly page: number;
  readonly pageSize: number;
  readonly total?: number;
}
interface SessionUser {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly twoFactorEnabled?: true;
}
interface ListParams {
  readonly page?: number;
  readonly pageSize?: number;
  readonly sort?: string;
  readonly fields?: readonly string[];
  readonly include?: readonly string[];
  readonly q?: string;
  readonly filters?: readonly Filter[];
}
type BulkOperation = {
  readonly operation: "update";
  readonly data: Row;
} | {
  readonly operation: "delete";
} | {
  readonly operation: "transition";
  readonly transition: string;
  readonly input?: Row;
};
type BulkResult = {
  readonly kind: "done";
  readonly outcomes: readonly BulkOutcome[];
} | {
  readonly kind: "queued";
  readonly jobId: string;
};
interface ValueProblem {
  readonly code: "required" | "tooShort" | "tooLong" | "tooSmall" | "tooBig" | "pattern";
  readonly values: Readonly<Record<string, number>>;
}
export declare function problemOf(field: MetaField, value: unknown, required?: boolean): ValueProblem | undefined;
type Line = Record<string, unknown>;
export declare const MAX_LINES = 200;
export declare const editableInline: (entity: MetaEntity) => readonly MetaInline[];
export declare function initialLines(entity: MetaEntity, row?: Row): Record<string, Line[]>;
export declare function linesBody(entity: MetaEntity, lines: Readonly<Record<string, readonly Line[]>>, changed: ReadonlySet<string>): Record<string, Row[]>;
export declare function lineProblems(inline: MetaInline, line: Readonly<Line>): {
  key: string;
  problem: ValueProblem;
}[];
export declare function linesChanged(inline: MetaInline, start: readonly Line[], now: readonly Line[]): boolean;
interface LineConflict {
  readonly id: string;
  readonly field: string | undefined;
  readonly mine: unknown;
  readonly theirs: unknown;
}
export declare function reapplyLines(inline: MetaInline, base: readonly Line[], mine: readonly Line[], theirs: readonly Line[]): {
  lines: Line[];
  conflicts: LineConflict[];
};
export declare const newLine: (inline: MetaInline) => Line;
interface DraftStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
type Values = Readonly<Record<string, unknown>>;
type Lines = Readonly<Record<string, readonly Line[]>>;
interface DraftRecord {
  readonly base?: Values;
  readonly lines?: Lines;
  readonly baseLines?: Lines;
}
export declare function isDirty(initial: Values, current: Values): boolean;
export declare const draftKey: (entity: string, id: string | undefined, userId: string) => string;
export declare function saveDraft(storage: DraftStorage, key: string, values: Values, now: number, skip?: ReadonlySet<string>, record?: DraftRecord): void;
export declare function loadDraft(storage: DraftStorage, key: string, now: number): Record<string, unknown> | undefined;
export declare function loadDraftRecord(storage: DraftStorage, key: string, now: number): DraftRecord;
export declare function clearDraft(storage: DraftStorage, key: string): void;
interface Conflict {
  readonly key: string;
  readonly base: unknown;
  readonly mine: unknown;
  readonly theirs: unknown;
}
export declare function reapply(base: Values, mine: Values, theirs: Values): {
  values: Record<string, unknown>;
  conflicts: Conflict[];
};
type FilterOperator = "eq" | "ne" | "in" | "lt" | "lte" | "gt" | "gte" | "null";
interface Filter {
  readonly field: string;
  readonly op: FilterOperator;
  readonly value: string;
}
export declare function operatorsOf(kind: string): readonly FilterOperator[];
interface FilterFault {
  readonly key: `filter.${"notOpen" | "condition" | "wholeNumber" | "number" | "yesOrNo" | "day" | "choice"}`;
  readonly values: {
    readonly field: string;
  };
}
export declare function filterFault(entity: MetaEntity, filter: Filter): FilterFault | undefined;
export declare function filterProblem(entity: MetaEntity, filter: Filter): string | undefined;
export declare function filterParams(entity: MetaEntity, filters: readonly Filter[]): Record<string, string>;
export declare function withFilters(filters: readonly Filter[], added: readonly Filter[]): Filter[];
export declare function dayFilters(field: string, op: FilterOperator, day: string): Filter[];
interface SavedView {
  readonly name: string;
  readonly filters: readonly Filter[];
  readonly q?: string;
  readonly sort?: string;
  readonly page?: number;
  readonly pageSize?: number;
}
export declare const viewsKey: (entity: string, userId: string) => string;
export declare const MAX_SEARCH = 100;
export declare function loadViews(storage: DraftStorage, key: string): SavedView[];
export declare function saveView(storage: DraftStorage, key: string, kept: SavedView): void;
export declare function deleteView(storage: DraftStorage, key: string, name: string): void;
export declare const sameView: (a: SavedView, b: SavedView) => boolean;
export declare function viewToSearch(view: SavedView): {
  filters?: readonly Filter[];
  q?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
};
export declare function viewFromSearch(search: Readonly<Record<string, unknown>>): SavedView;
interface CsvColumn {
  readonly key: string;
  readonly title: string;
}
export declare function csvOf(columns: readonly CsvColumn[], rows: readonly Readonly<Record<string, unknown>>[]): string;
export declare function exportPages(total: number, pageSize: number, limit: number): {
  pages: number;
  truncated: boolean;
};
interface BulkOutcome {
  readonly id: string;
  readonly status: string;
  readonly version?: number;
  readonly error?: {
    readonly code: string;
    readonly message: string;
  };
}
export declare function bulkSummary(outcomes: readonly BulkOutcome[]): {
  ok: number;
  failed: {
    id: string;
    code: string;
    message: string;
  }[];
};
export declare const PAGE_SIZES: readonly number[];
export declare const MAX_DEPTH = 1e4;
export declare function lastPage(total: number, pageSize: number): number;
export declare const shouldVirtualize: (rows: number) => boolean;
interface FieldProblem {
  readonly path: string;
  readonly code: string;
  readonly message: string;
}
export declare class AdminApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fix: string;
  readonly problems: readonly FieldProblem[];
  readonly current: Row | undefined;
  readonly retryAfter: number | undefined;
  constructor(status: number, code: string, message: string, fix: string, problems?: readonly FieldProblem[], current?: Row, retryAfter?: number);
}
interface AdminClientOptions {
  readonly baseUrl?: string;
  readonly fetch?: typeof fetch;
}
interface RequestInput {
  readonly body?: unknown;
  readonly headers?: Readonly<Record<string, string>>;
}
interface AdminClient {
  request(method: string, path: string, input?: RequestInput): Promise<unknown>;
  session(): Promise<SessionUser | undefined>;
  signOut(): Promise<void>;
  meta(): Promise<Meta>;
  list(entity: MetaEntity, params?: ListParams): Promise<Page>;
  get(entity: MetaEntity, id: string): Promise<Row>;
  create(entity: MetaEntity, body: Row): Promise<Row>;
  update(entity: MetaEntity, id: string, body: Row, version: number): Promise<Row>;
  remove(entity: MetaEntity, id: string, version: number): Promise<void>;
  transition(entity: MetaEntity, id: string, name: string, version: number, input?: Row): Promise<Row>;
  bulk(entity: MetaEntity, items: readonly {
    readonly id: string;
    readonly version: number;
  }[], change: BulkOperation): Promise<BulkResult>;
}
export declare function createAdminClient(options?: AdminClientOptions): AdminClient;
declare const en: {
  readonly "app.name": "Admin";
  readonly "appearance.label": "Appearance";
  readonly "appearance.light": "Light";
  readonly "appearance.dark": "Dark";
  readonly "appearance.system": "System";
  readonly "appearance.chosen": "chosen";
  readonly "language.label": "Language";
  readonly "auth.signOut": "Sign out";
  readonly "brand.tagline": "One tidy kit. Every change on record.";
  readonly "menu.label": "Main menu";
  readonly "menu.group.app": "Application";
  readonly "menu.group.people": "People";
  readonly "menu.group.content": "Content";
  readonly "menu.group.system": "System";
  readonly "account.menu": "Account menu";
  readonly "goto.button": "Go to a page…";
  readonly "goto.title": "Go to a page";
  readonly "goto.placeholder": "Name of a page";
  readonly "goto.none": "No page has that name.";
  readonly "breadcrumb.label": "Where you are";
  readonly "gate.loading": "Loading…";
  readonly "welcome.greeting": "Hello, {name}.";
  readonly "welcome.actions": "What you can add";
  readonly "welcome.new": "New {name}";
  readonly "welcome.subtitle": "Choose where to start.";
  readonly "welcome.title": "Welcome";
  readonly "welcome.empty": "Nothing here is open to you yet. Ask an administrator for a role.";
  readonly "gate.menuError": "The menu could not be loaded";
  readonly "gate.noAnswer": "The server did not answer";
  readonly "common.yes": "Yes";
  readonly "common.no": "No";
  readonly "common.close": "Close";
  readonly "common.cancel": "Cancel";
  readonly "pager.previous": "Previous";
  readonly "pager.next": "Next";
  readonly "pager.page": "Page {page}";
  readonly "common.delete": "Delete";
  readonly "list.new": "New";
  readonly "list.deleted": "Deleted";
  readonly "list.notDeleted": "The row was not deleted";
  readonly "list.confirmDelete": "Delete this row?";
  readonly "list.loadError": "The list could not be loaded";
  readonly "list.missing": "This screen does not exist, or it is not open to you.";
  readonly "list.filter": "Filter";
  readonly "list.filterField": "Field";
  readonly "list.filterOp": "Condition";
  readonly "list.filterValue": "Value";
  readonly "list.filterAdd": "Add filter";
  readonly "list.filterClear": "Clear filters";
  readonly "list.search": "Search by {fields}";
  readonly "list.more": "More filters";
  readonly "list.filterNull": "Empty or not";
  readonly "list.selected": "{count} selected";
  readonly "list.deleteSelected": "Delete selected";
  readonly "common.retry": "Try again";
  readonly "list.confirmDeleteNamed": "Delete “{name}”?";
  readonly "list.deleteNamed": "Delete {name}";
  readonly "list.none": "Nothing here yet";
  readonly "list.noneText": "What you add appears here.";
  readonly "list.noMatch": "Nothing matches";
  readonly "list.noMatchText": "Change or clear the filters.";
  readonly "list.confirmDeleteMany": "Delete {count} rows?";
  readonly "list.bulkDone": "{count} rows done";
  readonly "list.bulkFailed": "{count} rows were not changed: {why}";
  readonly "list.bulkQueued": "This is a large change. It runs in the background.";
  readonly "list.bulkDead": "The change in the background did not finish. Look at the rows before you try again.";
  readonly "list.bulkLost": "The result of the change in the background could not be read. Reload the list later.";
  readonly "filter.notOpen": "The list cannot be filtered by {field}.";
  readonly "filter.condition": "{field} does not take this condition.";
  readonly "filter.wholeNumber": "{field} must be a whole number.";
  readonly "filter.number": "{field} must be a number.";
  readonly "filter.yesOrNo": "{field}: choose yes or no.";
  readonly "filter.day": "{field}: choose a day.";
  readonly "filter.choice": "{field}: choose from the list.";
  readonly "filter.empty": "{field}: enter a value.";
  readonly "list.moves": "Move to";
  readonly "list.moved": "{name} done";
  readonly "list.notMoved": "The move was not made";
  readonly "list.setField": "Change a field";
  readonly "list.apply": "Apply";
  readonly "list.notChanged": "The rows were not changed";
  readonly "list.sort": "Sort by";
  readonly "list.tooDeep": "Only the first {count} rows can be paged through. Use a filter to find the others.";
  readonly "list.views": "Saved views";
  readonly "list.viewName": "Name of the view";
  readonly "list.viewSave": "Save view";
  readonly "list.viewDelete": "Delete view";
  readonly "list.viewSaved": "View saved";
  readonly "list.selectRow": "Select {name}";
  readonly "detail.details": "Details";
  readonly "detail.newRelated": "New {name}";
  readonly "detail.noRelated": "Nothing yet";
  readonly "detail.computed": "Filled in by the server";
  readonly "field.noControl": "No plugin gives a control for files, so this field cannot be changed here.";
  readonly "content.editor": "Content";
  readonly "content.paragraph": "Paragraph";
  readonly "content.heading": "Heading";
  readonly "content.bold": "Bold";
  readonly "content.italic": "Italic";
  readonly "content.strike": "Strikethrough";
  readonly "content.code": "Code";
  readonly "content.link": "Link";
  readonly "content.bullets": "Bulleted list";
  readonly "content.numbered": "Numbered list";
  readonly "content.quote": "Quote";
  readonly "content.table": "Table";
  readonly "content.add": "Insert block";
  readonly "content.image": "Image";
  readonly "content.gallery": "Gallery";
  readonly "content.video": "Video";
  readonly "content.cta": "Call to action";
  readonly "content.preview": "Preview";
  readonly "content.placeholder": "Start writing, or choose a block to insert.";
  readonly "content.counts": "{words} words · {characters} characters";
  readonly "content.format": "Formatting";
  readonly "content.lists": "Lists and quotes";
  readonly "content.insert": "Insert content";
  readonly "content.history": "Edit history";
  readonly "content.undo": "Undo";
  readonly "content.redo": "Redo";
  readonly "content.documentInvalid": "Correct the content before saving. Undo your last edit to return to a valid document.";
  readonly "content.alt": "Alternative text";
  readonly "content.imageUrl": "Image URL";
  readonly "content.chooseImage": "Choose from the library";
  readonly "content.mediaId": "Media ID";
  readonly "content.caption": "Caption";
  readonly "content.editBlock": "Edit";
  readonly "content.altHelp": "Describe the picture for people who cannot see it. Leave it empty for a picture that only decorates.";
  readonly "content.useMediaId": "Use a media record instead";
  readonly "content.useAddress": "Use an address instead";
  readonly "content.title": "Title";
  readonly "content.ctaLabel": "Button label";
  readonly "content.ctaText": "Supporting text";
  readonly "content.addImage": "Add image";
  readonly "content.invalid": "Check the fields and use a supported address, such as /about or https://example.com.";
  readonly "content.invalidCta": "Enter a button label and a destination such as /about or https://example.com. Keep each field within 2,000 characters.";
  readonly "content.invalidImage": "For each image, enter an HTTPS image URL, a path starting with /, or a media record UUID. Keep alternative text and captions within 2,000 characters.";
  readonly "content.invalidVideo": "Enter the HTTPS address of a YouTube or Vimeo video and a title. Keep each field within 2,000 characters.";
  readonly "content.storedInvalid": "This document could not be opened. Its saved value is preserved.";
  readonly "relation.search": "Type to search";
  readonly "relation.pick": "Pick one";
  readonly "relation.none": "Nothing found";
  readonly "lines.invalid": "Some lines are not valid";
  readonly "lines.none": "No lines yet";
  readonly "lines.add": "Add {name}";
  readonly "lines.remove": "Remove";
  readonly "lines.removeLine": "Remove {name}";
  readonly "plugin.failed": "This part could not be shown";
  readonly "page.closed": "This page is not open to you";
  readonly "list.op.eq": "is";
  readonly "list.op.ne": "is not";
  readonly "list.op.in": "is one of";
  readonly "list.op.lt": "is less than";
  readonly "list.op.lte": "is at most";
  readonly "list.op.gt": "is more than";
  readonly "list.op.gte": "is at least";
  readonly "list.op.null": "is empty";
  readonly "form.saved": "Saved";
  readonly "form.notSaved": "The row was not saved";
  readonly "form.edit": "Edit {name}";
  readonly "form.new": "New {name}";
  readonly "form.save": "Save";
  readonly "problem.required": "This field is required";
  readonly "problem.tooShort": "At least {min} characters";
  readonly "problem.tooLong": "At most {max} characters";
  readonly "problem.tooSmall": "At least {min}";
  readonly "problem.tooBig": "At most {max}";
  readonly "problem.pattern": "The value is not in the form that is expected";
  readonly "form.conflictTitle": "Someone else changed this row";
  readonly "form.conflictBody": "Reload the page to see the new version, then make your change again.";
  readonly "form.rowLoadError": "The row could not be loaded";
  readonly "form.missing": "This screen does not exist.";
  readonly "shell.offline": "You are offline. Changes are not saved until the connection is back.";
  readonly "error.title": "Something went wrong";
  readonly "error.retry": "Try again";
  readonly "row.actions": "Actions for {name}";
  readonly "filterbar.button": "Filters";
  readonly "filterbar.count": "Filters ({count})";
  readonly "savebar.text": "You have unsaved changes";
  readonly "savebar.discard": "Discard";
  readonly "technical.title": "Technical details";
  readonly "technical.copy": "Copy {name}";
  readonly "technical.copyShort": "Copy";
  readonly "technical.copied": "Copied";
  readonly "table.columns": "Columns";
  readonly "table.moveUp": "Move {name} up";
  readonly "table.moveDown": "Move {name} down";
  readonly "table.density": "Row height";
  readonly "table.comfortable": "Comfortable";
  readonly "table.compact": "Compact";
  readonly "table.reset": "Reset the table";
  readonly "table.views": "Views";
  readonly "table.viewNone": "No saved view yet";
  readonly "table.viewSave": "Save this view";
  readonly "table.viewName": "Name of the view";
  readonly "table.viewDelete": "Delete the view {name}";
  readonly "table.export": "Export";
  readonly "import.open": "Import";
  readonly "import.title": "Import {name}";
  readonly "import.step.file": "File";
  readonly "import.step.columns": "Columns";
  readonly "import.step.result": "Check";
  readonly "import.step.run": "Import";
  readonly "import.drop": "Drop a CSV or Excel file here, or choose one";
  readonly "import.choose": "Choose a file";
  readonly "import.sending": "Sending the file…";
  readonly "import.template.xlsx": "Empty Excel file with the headers";
  readonly "import.template.csv": "Empty CSV file with the headers";
  readonly "import.reading": "Reading the file…";
  readonly "import.file": "File: {name}. Rows: {count}.";
  readonly "import.column": "Column of the data";
  readonly "import.source": "Column of the file";
  readonly "import.skipColumn": "Not imported";
  readonly "import.required": "required";
  readonly "import.sample": "First rows of the file";
  readonly "import.policy": "A record that exists already, found by {key}";
  readonly "import.policy.skip": "Leave it as it is";
  readonly "import.policy.overwrite": "Change the mapped columns";
  readonly "import.policy.fail": "Report it as a failed row";
  readonly "import.missing": "Choose a column of the file for: {names}";
  readonly "import.check": "Check the file";
  readonly "import.checking": "Checking every row. Nothing is saved yet…";
  readonly "import.passed": "Rows that can be imported: {count}";
  readonly "import.failedCount": "Rows that cannot be imported: {count}";
  readonly "import.nothing": "No row can be imported. Fix the file and send it again.";
  readonly "import.problems": "First problems";
  readonly "import.row": "Row {row}";
  readonly "import.failedFile": "Download the failed rows";
  readonly "import.back": "Change the columns";
  readonly "import.run": "Import the rows ({count})";
  readonly "import.running": "Importing. You can close this window; the import goes on.";
  readonly "import.progress": "Progress of the import";
  readonly "import.cancel": "Cancel the import";
  readonly "import.cancelAsk": "Cancel the import? The rows that are imported already stay.";
  readonly "import.keep": "Keep importing";
  readonly "import.done": "The import is done.";
  readonly "import.cancelled": "The import was cancelled.";
  readonly "import.created": "Added: {count}";
  readonly "import.updated": "Changed: {count}";
  readonly "import.skipped": "Left as they were: {count}";
  readonly "import.again": "Import another file";
  readonly "import.discard": "Discard this file";
  readonly "import.failed.type": "Choose a file that ends in .csv or .xlsx.";
  readonly "import.failed.empty": "The file is empty.";
  readonly "import.failed.unreadable": "The file cannot be read. Save it again as CSV UTF-8 or Excel.";
  readonly "import.failed.rows": "The file has more rows than one import takes. Split it.";
  readonly "import.failed.large": "The file is too large. Split it.";
  readonly "import.failed.forbidden": "You may not import this data.";
  readonly "import.failed.open": "You have several imports that are not done. Finish or discard one first.";
  readonly "import.failed.xlsx": "This installation cannot read Excel files. Send CSV.";
  readonly "import.failed.other": "The import could not go on. Try again in a moment.";
  readonly "export.title": "Export";
  readonly "export.what": "Rows to export";
  readonly "export.all": "All rows that match the filters";
  readonly "export.chosen": "Chosen rows ({count})";
  readonly "export.tooManyChosen": "At most {limit} chosen rows can be exported at once.";
  readonly "export.format": "File format";
  readonly "export.xlsx": "Excel (.xlsx)";
  readonly "export.csv": "CSV (.csv)";
  readonly "export.holds": "The file holds every column that you may read, also those that the table does not show.";
  readonly "export.start": "Make the file";
  readonly "export.preparing": "The file is being made…";
  readonly "export.slow": "This is taking longer than usual. Keep this window open to download the file.";
  readonly "export.stop": "Cancel the export";
  readonly "export.ready": "The file is ready. Rows: {count}.";
  readonly "export.download": "Download the file";
  readonly "export.done": "Done";
  readonly "export.retry": "Try again";
  readonly "export.failed.rows": "There are more rows than one export holds. Narrow the filters.";
  readonly "export.failed.forbidden": "You may not export this data.";
  readonly "export.failed.cell": "A value is too long for a cell of Excel. Choose CSV.";
  readonly "export.failed.large": "This is too much for an Excel file. Choose CSV, or narrow the filters.";
  readonly "export.failed.query": "These filters cannot be exported. Change them and try again.";
  readonly "export.failed.other": "The file could not be made. Try again in a moment.";
  readonly "document.print": "Print";
  readonly "document.preparing": "The document is being made…";
  readonly "document.slow": "This is taking longer than usual.";
  readonly "document.ready": "The document is ready.";
  readonly "document.download": "Download again";
  readonly "document.failed.forbidden": "You may not print this document.";
  readonly "document.failed.missing": "This record is no longer there.";
  readonly "document.failed.glyph": "A character of this record cannot be printed with the fonts of this installation. Ask an administrator to add a font.";
  readonly "document.failed.many": "You have several documents that are not done. Wait for one to end.";
  readonly "document.failed.other": "The document could not be made. Try again in a moment.";
  readonly "table.selected": "{count} selected";
  readonly "table.clear": "Clear the choice";
  readonly "table.chooseRow": "Choose {name}";
  readonly "table.chooseAll": "Choose every row of this page";
  readonly "table.bulkDone": "{count} done";
  readonly "table.bulkFailed": "{count} not done";
  readonly "table.pageSize": "Rows a page";
  readonly "table.perPage": "{size} / page";
  readonly "table.sortUp": "{name}: ascending";
  readonly "table.sortDown": "{name}: descending";
  readonly "verb.read": "view";
  readonly "verb.create": "create";
  readonly "verb.update": "edit";
  readonly "verb.delete": "delete";
  readonly "verb.write": "edit";
  readonly "verb.manage": "manage";
  readonly "verb.export": "export";
  readonly "error.updated": "The application was updated. Reload the page to continue.";
  readonly "error.reload": "Reload";
  readonly "error.notFound": "This page was not found";
  readonly "error.notFoundHelp": "The address may be wrong, or the page was moved.";
  readonly "error.home": "Go to the start";
  readonly "error.conflict": "Another record has this value already, or the record is in use elsewhere.";
  readonly "error.forbidden": "You may not do this.";
  readonly "error.invalid": "Some values are not valid.";
  readonly "error.stale": "Someone else changed this record. Read it again, then make your change.";
  readonly "error.internal": "The server had a problem. Try again later.";
  readonly "form.leave": "You have unsaved changes. Leave this page?";
  readonly "form.draftFound": "A draft of this form was found on this browser.";
  readonly "form.draftConflicts": "Others changed these since the draft was kept. The form has your values.";
  readonly "form.draftOld": "This draft does not say what the record was then, so it may take a newer change back. Check the values before you save.";
  readonly "form.draftRestore": "Restore the draft";
  readonly "form.draftDiscard": "Discard it";
  readonly "conflict.changedBy": "Changed by {who} on {when}";
  readonly "conflict.unknownUser": "another user";
  readonly "conflict.field": "Field";
  readonly "conflict.mine": "Your value";
  readonly "conflict.theirs": "Their value";
  readonly "conflict.lines": "Lines: {count}";
  readonly "conflict.lineRemoved": "removed";
  readonly "conflict.keepMine": "Keep my changes on top of theirs";
  readonly "conflict.takeTheirs": "Discard mine and take theirs";
  readonly "account.mine": "My account";
};
type MessageKey = keyof typeof en;
type Dictionary = Readonly<Record<MessageKey, string>>;
type Locale = "en" | "vi" | "zh";
export declare const LOCALES: readonly Locale[];
export declare function loadMessages(locale: Locale): Promise<Dictionary>;
export declare function fillText(text: string, values?: Readonly<Record<string, string | number>>): string;
export declare function translator(dictionary?: Dictionary): (key: MessageKey, values?: Readonly<Record<string, string | number>>) => string;
export declare function localeOf(languages: readonly string[], saved: string | undefined, supported?: readonly Locale[]): Locale;
export declare function formatNumber(locale: Locale, value: number | string): string;
export declare function languageName(tag: string, locale: Locale): string;
export declare function formatDate(locale: Locale, day: string): string;
export declare function formatDateTime(locale: Locale, instant: string, timeZone?: string): string;
export declare function formatMoney(locale: Locale, amount: string, currency: string): string;
interface Look {
  readonly name?: string;
  readonly logo?: string;
  readonly logoDark?: string;
  readonly favicon?: string;
  readonly tagline?: Readonly<Record<string, string>>;
  readonly locale?: Locale;
  readonly primary?: string;
  readonly mode?: "light" | "dark" | "auto";
}
type LookReader = (client: AdminClient) => Promise<Look>;
export declare function readLook(value: unknown): Look;
export declare function mergeLooks(looks: readonly Look[]): Look;
type Load<C> = () => Promise<{
  default: C;
}>;
type NameResolver = (client: AdminClient, values: readonly string[]) => Promise<Readonly<Record<string, string>>>;
interface Contribution<C> {
  readonly id: string;
  readonly load: Load<C>;
  readonly permission?: string;
}
interface MenuContribution {
  readonly page: string;
  readonly group?: string;
  readonly icon?: string;
  readonly permission?: string;
}
interface PageContribution<C> {
  readonly path: string;
  readonly title: string;
  readonly load: Load<C>;
  readonly permission?: string;
}
interface GateState {
  readonly metaError: unknown;
}
type Texts = Readonly<Record<string, string>>;
interface AdminPartInput<C> {
  readonly name: string;
  readonly menu?: readonly MenuContribution[];
  readonly pages?: readonly PageContribution<C>[];
  readonly headerActions?: readonly Contribution<C>[];
  readonly notices?: readonly Contribution<C>[];
  readonly recordTabs?: readonly (Contribution<C> & {
    readonly entity: string;
    readonly title: string;
  })[];
  readonly fields?: readonly (Omit<Contribution<C>, "load"> & {
    readonly widget: string;
    readonly load?: Load<C>;
    readonly names?: Load<NameResolver>;
  })[];
  readonly homeBlocks?: readonly (Contribution<C> & {
    readonly title: string;
  })[];
  readonly accountTabs?: readonly (Contribution<C> & {
    readonly title: string;
  })[];
  readonly publicPages?: readonly {
    readonly path: string;
    readonly load: Load<C>;
  }[];
  readonly signIn?: {
    readonly load: Load<C>;
  };
  readonly gates?: readonly (Contribution<C> & {
    readonly needed: (state: GateState) => boolean;
  })[];
  readonly listActions?: readonly (Contribution<C> & {
    readonly entity: string;
  })[];
  readonly screens?: readonly (Contribution<C> & {
    readonly replace: `list:${string}` | `form:${string}`;
  })[];
  readonly look?: () => Promise<{
    default: LookReader;
  }>;
  readonly messages?: Partial<Record<Locale, () => Promise<{
    default: Texts;
  }>>>;
}
type AdminPart<C> = AdminPartInput<C>;
type AdminView = ((props: never) => unknown) | (new (props: never) => unknown);
export declare function defineAdminPlugin<C = AdminView>(input: AdminPartInput<NoInfer<C>>): AdminPart<C>;
export declare function shortNameOf(name: string): string;
interface AdminProblem {
  readonly plugin: string;
  readonly code: string;
  readonly message: string;
}
type Slot<C, K extends keyof AdminPartInput<C>> = NonNullable<AdminPartInput<C>[K]> extends readonly (infer T)[] ? T : never;
type Owned<T> = T & {
  readonly plugin: string;
};
interface AdminRegistry<C> {
  readonly menu: readonly Owned<MenuContribution>[];
  readonly pages: readonly Owned<Slot<C, "pages">>[];
  readonly headerActions: readonly Owned<Slot<C, "headerActions">>[];
  readonly notices: readonly Owned<Slot<C, "notices">>[];
  readonly recordTabs: readonly Owned<Slot<C, "recordTabs">>[];
  readonly listActions: readonly Owned<Slot<C, "listActions">>[];
  readonly fields: readonly Owned<Slot<C, "fields">>[];
  readonly homeBlocks: readonly Owned<Slot<C, "homeBlocks">>[];
  readonly accountTabs: readonly Owned<Slot<C, "accountTabs">>[];
  readonly publicPages: readonly Owned<Slot<C, "publicPages">>[];
  readonly signIn: Owned<NonNullable<AdminPartInput<C>["signIn"]>> | undefined;
  readonly gates: readonly Owned<Slot<C, "gates">>[];
  readonly screens: readonly Owned<Slot<C, "screens">>[];
  readonly parts: readonly AdminPart<C>[];
}
export declare function composeAdmin<C>(parts: readonly AdminPart<C>[]): {
  readonly admin: AdminRegistry<C>;
  readonly problems: readonly AdminProblem[];
};
export declare function messageProblems<C>(parts: readonly AdminPart<C>[], languages: readonly string[]): Promise<readonly AdminProblem[]>;
export declare function gatesFor<T extends {
  readonly permission?: string;
}>(gates: readonly T[], held: readonly string[] | undefined): readonly T[];
export declare function allowed<T extends {
  readonly permission?: string;
}>(items: readonly T[], can: ReadonlySet<string>): readonly T[];
export declare function labelOf(entity: MetaEntity, language: string): string;
export declare function columnsOf(entity: MetaEntity): readonly MetaField[];
export declare function viewedOnly(entity: MetaEntity): MetaEntity;
export declare function formFieldsOf(entity: MetaEntity): readonly MetaField[];
export declare function listFields(entity: MetaEntity): readonly string[];
export declare function initialValues(entity: MetaEntity, row?: Row): Record<string, unknown>;
export declare function bodyOf(entity: MetaEntity, values: Readonly<Record<string, unknown>>, updating: boolean): Row;
export declare function titleOf(entity: MetaEntity | undefined, row: Row, hint?: string): string;
export declare function includeOf(entity: MetaEntity): readonly string[];
export declare function relationLabel(entities: readonly MetaEntity[], field: MetaField, row: Row): string | undefined;
export declare function allows(entity: MetaEntity, action: "create" | "update" | "delete"): boolean;
interface Signal {
  readonly event: string;
  readonly entity?: string;
  readonly id?: string;
  readonly version?: number;
}
interface SignalStream {
  readonly readyState: number;
  addEventListener(type: string, listener: (event: {
    readonly data?: unknown;
  }) => void): void;
  close(): void;
}
type SignalStreamConstructor = new (url: string, init?: {
  readonly withCredentials?: boolean;
}) => SignalStream;
interface SignalOptions {
  readonly url: string;
  readonly eventSource?: SignalStreamConstructor | undefined;
  onSignal(signal: Signal): void;
  onUp(first: boolean): void;
  onDown(): void;
}
export declare function openSignals(options: SignalOptions): () => void;
export declare function openSignalsFor(meta: {
  readonly realtime?: boolean;
}, options: SignalOptions): () => void;
export declare function keysOf(signal: Signal): readonly (readonly unknown[])[];
export declare const isNetworkFailure: (error: unknown) => boolean;
export declare function shouldRetry(failures: number, error: unknown): boolean;
export declare function backoffMs(attempt: number, random?: () => number): number;
interface Connection {
  readonly online: boolean;
}
type ConnectionEvent = "online" | "offline" | "request-failed" | "request-ok";
export declare function connection(state: Connection, event: ConnectionEvent): Connection;
export declare function isChunkError(error: unknown): boolean;
export declare function chunkReload(now: number, lastReloadAt: number | undefined): "reload" | "show";
type Shortcut = "save" | "new" | "search" | "goto";
interface KeyPress {
  readonly key: string;
  readonly ctrl: boolean;
  readonly meta: boolean;
  readonly alt: boolean;
  readonly shift: boolean;
  readonly typing: boolean;
}
export declare function shortcutOf(press: KeyPress): Shortcut | undefined;
export declare function routeShape(path: string): string;
interface ErrorReport {
  readonly kind: string;
  readonly message: string;
  readonly frames: readonly string[];
  readonly route: string;
  readonly release?: string;
}
export declare function errorReport(error: unknown, context: {
  readonly route: string;
  readonly release?: string;
}): ErrorReport;
interface Vital {
  readonly name: string;
  readonly value: number;
  readonly rating: string;
}
interface VitalReport extends Vital {
  readonly route: string;
}
export declare function vitalReport(vital: Vital, path: string): VitalReport;
export declare function sampled(rate: number, random?: () => number): boolean;
export declare function ratingOf(name: string, value: number): "good" | "needs-improvement" | "poor";
export declare function dedupe(seen: Set<string>, report: {
  readonly kind: string;
  readonly message: string;
  readonly route: string;
}, max?: number): boolean;
interface PrintableDocument {
  readonly name: string;
  readonly label: string;
}
interface PrintedFile {
  readonly url: string;
  readonly name: string;
}
type DocumentAnswer = {
  readonly state: "rendering";
} | {
  readonly state: "done";
  readonly file: PrintedFile;
} | {
  readonly state: "failed";
  readonly code: string;
};
export declare function listDocuments(client: Pick<AdminClient, "request">, entity: string, language: string): Promise<readonly PrintableDocument[]>;
export declare function askDocument(client: Pick<AdminClient, "request">, document: string, recordId: string, language: string): Promise<string>;
export declare function readDocument(client: Pick<AdminClient, "request">, id: string): Promise<DocumentAnswer>;
export declare function cancelDocument(client: Pick<AdminClient, "request">, id: string): Promise<void>;
export declare function documentProblem(reason: unknown): MessageKey;
type BulkJobAnswer = {
  readonly state: "running";
} | {
  readonly state: "done";
  readonly outcomes: readonly BulkOutcome[];
} | {
  readonly state: "failed";
};
export declare function readBulkJob(client: Pick<AdminClient, "request">, id: string): Promise<BulkJobAnswer>;
type Texts$1 = (key: MessageKey) => string;
export declare function codeText(t: Texts$1, error: {
  readonly code: string;
  readonly message: string;
}): string;
export declare function errorText(t: Texts$1, error: unknown): string;
export declare const MOST_CHOSEN = 1e3;
type ExportFormat = "csv" | "xlsx";
interface ExportAsked {
  readonly definition: string;
  readonly format: ExportFormat;
  readonly query: Readonly<Record<string, string | number | boolean | undefined>>;
  readonly ids?: readonly string[];
  readonly language?: string;
}
interface ExportedFile {
  readonly url: string;
  readonly name: string;
}
type ExportAnswer = {
  readonly state: "exporting";
} | {
  readonly state: "done";
  readonly rows: number;
  readonly file: ExportedFile;
} | {
  readonly state: "failed";
  readonly code: string;
};
export declare function askExport(client: Pick<AdminClient, "request">, asked: ExportAsked): Promise<string>;
export declare function readExport(client: Pick<AdminClient, "request">, id: string): Promise<ExportAnswer>;
export declare function cancelExport(client: Pick<AdminClient, "request">, id: string): Promise<void>;
export declare const pollDelay: (asked: number) => number;
export declare function exportProblem(reason: unknown): MessageKey;
type Calls = Pick<AdminClient, "request">;
type ImportPolicy = "skip" | "overwrite" | "fail";
interface ImportColumnRight {
  readonly key: string;
  readonly label: Readonly<Record<string, string>>;
  readonly kind: string;
  readonly values?: readonly string[];
  readonly required: boolean;
}
interface ImportRights {
  readonly key?: string;
  readonly policies: readonly ImportPolicy[];
  readonly columns: readonly ImportColumnRight[];
}
type ImportState = "uploading" | "inspecting" | "uploaded" | "checking" | "checked" | "running" | "done" | "failed" | "cancelled";
interface ImportProblemRow {
  readonly row: number;
  readonly column?: string;
  readonly code: string;
  readonly message: string;
}
interface ImportView {
  readonly state: ImportState;
  readonly filename: string;
  readonly headers: readonly string[];
  readonly sample: readonly (readonly string[])[];
  readonly mapping: Readonly<Record<string, number>>;
  readonly policy?: ImportPolicy;
  readonly rows: number;
  readonly processed: number;
  readonly counts?: Readonly<Record<string, number>>;
  readonly problems: readonly ImportProblemRow[];
  readonly failedFile?: {
    readonly url: string;
    readonly name: string;
  };
  readonly code?: string;
}
export declare function readImportRights(client: Calls, definition: string): Promise<ImportRights | undefined>;
export declare function importFileProblem(file: {
  readonly name: string;
  readonly size: number;
}): MessageKey | undefined;
export declare const templateAddress: (definition: string, format: "csv" | "xlsx", language: string) => string;
export declare function removeImport(client: Calls, id: string): Promise<void>;
export declare function sendImport<File extends {
  readonly name: string;
  readonly size: number;
}>(client: Calls, asked: {
  readonly definition: string;
  readonly file: File;
  readonly language?: string;
}, send: (url: string, init: {
  method: string;
  headers: Record<string, string>;
  body: File;
  credentials: "omit";
}) => Promise<{
  readonly ok: boolean;
  readonly status: number;
}>): Promise<string>;
export declare function checkImport(client: Calls, id: string, mapping: Readonly<Record<string, number>>, policy: ImportPolicy, language?: string): Promise<void>;
export declare function runImport(client: Calls, id: string): Promise<void>;
export declare function readImport(client: Calls, id: string): Promise<ImportView>;
export declare function openImport(client: Calls, definition: string): Promise<string | undefined>;
type ImportStep = "file" | "columns" | "result" | "run";
export declare function importStep(state: ImportState): {
  readonly step: ImportStep;
  readonly busy: boolean;
};
export declare function missingColumns(rights: ImportRights, mapping: Readonly<Record<string, number>>, policy: ImportPolicy): string[];
export declare function importProblem(reason: unknown): MessageKey;
export declare function stateKeyOf(entity: MetaEntity): string | undefined;
export declare function transitionsFor(entity: MetaEntity, row: Row): readonly MetaTransition[];
export declare function commonTransitions(entity: MetaEntity, rows: readonly Row[]): readonly MetaTransition[];
export declare function inputFieldsOf(schema: Readonly<Record<string, unknown>> | undefined): readonly MetaField[];
export declare function patchRow(rows: readonly Row[], id: string, patch: Readonly<Record<string, unknown>>): Row[];
export declare function transitionPatch(entity: MetaEntity, transition: MetaTransition, row: Row): Record<string, unknown>;
export declare const isUnset: (value: unknown) => boolean;
export declare function evaluateWhen(when: When, values: Readonly<Record<string, unknown>>): boolean;
interface FieldStates {
  readonly visible: ReadonlySet<string>;
  readonly required: ReadonlySet<string>;
}
export declare function statesOf(fields: readonly MetaField[], values: Readonly<Record<string, unknown>>): FieldStates;
export declare function visibleValues(fields: readonly MetaField[], values: Readonly<Record<string, unknown>>): Record<string, unknown>;
export declare const conditionalFields: (entity: MetaEntity) => readonly MetaField[];
interface Related {
  readonly entity: MetaEntity;
  readonly via: MetaField;
}
export declare function relatedOf(meta: Meta, entity: MetaEntity): readonly Related[];
export declare const relatedFilter: (related: Related, id: string) => Filter;
export declare const relatedDefaults: (related: Related, id: string) => Readonly<Record<string, string>>;
export declare function prefillOf(form: readonly MetaField[], search: Readonly<Record<string, unknown>>): Record<string, string>;
export declare function readOnlyOf(entity: MetaEntity, row: Row): {
  readonly key: string;
  readonly value: unknown;
}[];
export declare function labelText(label: MetaLabel | undefined, locale: string, fallback?: string): string;
interface CursorPages {
  readonly trail: readonly (string | undefined)[];
}
export declare const firstPage: CursorPages;
export declare const cursorOf: (pages: CursorPages) => string | undefined;
export declare const nextPage: (pages: CursorPages, cursor: string | null | undefined) => CursorPages;
export declare const previousPage: (pages: CursorPages) => CursorPages;
interface ListAnswer<T> {
  readonly rows: readonly T[];
  readonly nextCursor?: string;
  readonly total?: number;
}
export declare function listOf<T>(body: unknown, read: (row: Record<string, unknown>) => T | undefined): ListAnswer<T>;
export declare function queryOf(values: Readonly<Record<string, string | number | boolean | undefined>>): string;
interface BrandSettings {
  readonly name?: string;
  readonly logo?: string;
  readonly tagline?: string | MetaLabel;
}
interface MenuGroupSettings {
  readonly id: string;
  readonly label?: string | MetaLabel;
  readonly items: readonly string[];
}
interface AdminSettings {
  readonly brand?: BrandSettings;
  readonly menu?: readonly MenuGroupSettings[];
}
export declare const BUILTIN_MENU_GROUPS: readonly string[];
export declare function parseAdminSettings(input: unknown): AdminSettings;
export declare const adminSection: {
  readonly key: "admin";
  readonly parser: {
    parse(input: unknown): AdminSettings | undefined;
  };
};
export declare function readAdminSettings(text: string | null | undefined): AdminSettings;
interface MenuEntry {
  readonly key: string;
  readonly path: string;
  readonly label: MetaLabel;
  readonly name: string;
  readonly icons: readonly string[];
}
interface MenuGroup {
  readonly id: string;
  readonly label?: string | MetaLabel;
  readonly entries: readonly MenuEntry[];
}
interface MenuPage {
  readonly path: string;
  readonly module: string;
  readonly label: MetaLabel;
  readonly icons: readonly string[];
  readonly group?: string;
}
export declare const DEFAULT_MENU: readonly MenuGroupSettings[];
export declare function menuOf(meta: Meta, order?: readonly MenuGroupSettings[], pages?: readonly MenuPage[]): MenuGroup[];
export declare function searchMenu(groups: readonly MenuGroup[], text: string, labelOfEntry: (entry: MenuEntry) => string): MenuEntry[];
export declare function currentEntry(groups: readonly MenuGroup[], path: string): {
  readonly group: MenuGroup;
  readonly entry: MenuEntry;
} | undefined;
export declare const packageName = "@bieberkit/admin-core";
export { type AdminClient, type AdminClientOptions, type AdminPart, type AdminPartInput, type AdminProblem, type AdminRegistry, type AdminSettings, type AdminView, type BrandSettings, type BulkJobAnswer, type BulkOperation, type BulkOutcome, type BulkResult, type Conflict, type Connection, type ConnectionEvent, type Contribution, type CsvColumn, type CursorPages, type Dictionary, type DocumentAnswer, type DraftRecord, type DraftStorage, en as ENGLISH, type ErrorReport, type ExportAnswer, type ExportAsked, type ExportFormat, type ExportedFile, type FieldProblem, type FieldStates, type Filter, type FilterFault, type FilterOperator, type GateState, type ImportColumnRight, type ImportPolicy, type ImportProblemRow, type ImportRights, type ImportState, type ImportStep, type ImportView, type KeyPress, type Line, type LineConflict, type ListAnswer, type ListParams, type Load, type Locale, type Look, type LookReader, type MenuContribution, type MenuEntry, type MenuGroup, type MenuGroupSettings, type MenuPage, type MessageKey, type Meta, type MetaEntity, type MetaField, type MetaInline, type MetaLabel, type MetaTransition, type NameResolver, type Owned, type Page, type PageContribution, type PrintableDocument, type PrintedFile, type Related, type RequestInput, type Row, type SavedView, type SessionUser, type Shortcut, type Signal, type SignalOptions, type SignalStream, type SignalStreamConstructor, type Texts, type ValueProblem, type Vital, type VitalReport, type When };
```
