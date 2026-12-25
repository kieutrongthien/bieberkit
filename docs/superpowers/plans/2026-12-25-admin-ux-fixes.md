<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-25-admin-ux-fixes.md
  @description Plan to fix the defects of the admin that the review of 1.1.0 found: values that a save changes or loses, errors that nobody sees, and lists that lose their place.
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

# Admin fixes after the review of 1.1.0: implementation plan

- Status: Done on 2026-12-25

> **For agentic workers:** Use `superpowers:executing-plans` inline. Work in the current checkout. Steps use checkbox (`- [ ]`) syntax.

**Goal:** a save changes only what the person changed, every refusal is seen where it belongs, and a list keeps its place.

**Architecture:** the rules go into plain functions of `@bieberkit/admin-core` or `lib/`, tested without a browser, and the screens of `@bieberkit/admin-antd` use them. The generic list takes the components that the Users screen already has (`FilterBar`, `DataList`, `useSelection`), so there is one way to draw a list (P1).

**Tech Stack:** React 19, Ant Design 6, TanStack Query and Router, vitest, Playwright.

**Spec:** `docs/spec/SPEC.md` (UI-05, UI-11, UI-13, UI-16 to UI-19, UI-39, UI-40, MOD-09) and `docs/modules/admin-ux.md`. The core is in [2026-12-25-core-reliability.md](2026-12-25-core-reliability.md).

## Global Constraints

- Test first. A test is named after its requirement. Run only the touched files while working, and `pnpm gate` before a task is called done.
- `pnpm check:api` when the exports of a package change (`pnpm api:update` writes the report).
- One commit for each task: `git commit -s`, Conventional Commits, files staged by name, no `Co-Authored-By`. A changeset for each published package that changes behavior.
- Nothing external inside a transaction, and only services open transactions (MOD-16). Errors are `BkError` subclasses with a stable code (MOD-17).
- No new runtime dependency, and no change under `.github/`, `.agents/`, `.claude/` or to the supply-chain settings.
- Every new text is in en, vi and zh. A pull request that changes a screen has a browser test in `e2e/screens.spec.ts` and passes `e2e/accessibility.spec.ts`.
- The fixture `e2e/fixtures/crm` gets `meeting: f.dateTime().optional()` and `price: f.money({ currency: 'VND' }).optional()` on `Account` in U1.

## Evidence

Chromium on 2026-12-25 at `a335dae`, zone `Asia/Ho_Chi_Minh`, against a project made as `e2e/serve.mjs` makes it. "Read" means found in the code and not shown.

| Task | What a person meets                                                                                                               | Shown by                                               |
| ---- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| U1   | A date and time moves back 7 hours at **each** save, also when only the note was changed: 10:00Z, 03:00Z, 20:00Z the day before   | Run                                                    |
| U2   | A `money` field looks empty although it has a value, and typing in it gives 400: it cannot be set in the admin                    | Run                                                    |
| U3   | "Keep my changes" after a conflict deletes the line that another person added                                                     | Run                                                    |
| U4   | After a move of the state, "Discard" empties the lines on the screen                                                              | Run                                                    |
| U5   | A record that is opened again shows the old values from the cache, and its save conflicts with nobody but the cache               | Run                                                    |
| U6   | A restored draft puts old values over what others saved since: `visits` 99 became 1 and their note was lost                       | Run                                                    |
| U7   | A problem that the server finds in a line is shown nowhere: Save seems to do nothing                                              | Run                                                    |
| U8   | Page 2, open a record, Back: page 1. After a save the filters are gone                                                            | Run                                                    |
| U8   | Deleting the last row of page 2 leaves an empty table                                                                             | Run                                                    |
| U8   | The pager offers page 405 of 10,126 rows. It fails, the pager goes away, and "Try again" fails again                              | Run                                                    |
| U8   | Choosing a row on page 2 drops the one chosen on page 1                                                                           | Run                                                    |
| U8   | A refetch that fails takes the loaded table away                                                                                  | Run                                                    |
| U9   | No search box although the API has `q`; dates, numbers and `in` are typed as raw text, and a relation filter shows an id          | Run for the search box, read for the rest              |
| U10  | The conflict names the other person by a UUID and tells the time in UTC. Errors of the server are English in the Vietnamese admin | Run                                                    |
| U11  | A bulk change above 100 rows says "queued" and never tells how it ended                                                           | Read                                                   |
| U12  | `Báo cáo quý.pdf` is stored as `Ba_o_ca_o_quy_.pdf`, `Đơn đặt hàng.pdf` as `o_n_a_t_ha_ng.pdf`, `报告.pdf` as `file_pdf`          | Run of the expression in `uploadName`; `file_pdf` read |
| U12  | On a phone the title of the page in the header is cut with no "…"                                                                 | Seen                                                   |

What was fine: the 13 entries of the menu and the account page at 1280 and 375 px in Vietnamese have no sideways scroll and no error in the console.

## Review Focus

- A time in the hour that a change to summer time skips or repeats must not move when it was not touched (U1).
- Seconds and milliseconds of an instant that was not touched must stay (U1).
- A line that both people changed is shown as a conflict, and one that the other deleted does not come back in silence (U3).
- A draft kept by 1.1.0 has no version: it is offered with the warning and does not fail (U6).
- An old link with no page in it opens page 1, and a page past the end goes to the last one (U8).

## Order

U1 to U3 and U6 change or delete data that nobody touched, so they come first, and U1 deserves a patch release of its own. U4, U5 and U7 follow. U8 and U9 rebuild the list and are one piece of work. U10 to U12 are independent.

---

Each task has the same steps, so they are written once: **(1)** write the tests listed under it, **(2)** run them and see them fail for the reason given in "Evidence", **(3)** make the change, **(4)** run them and see them pass, **(5)** add the changeset and commit.

### Task U1: a date and time keeps its instant

**Files:** `packages/admin-antd/src/screens/controls.tsx` (`toControl`, `fromControl`), test `packages/admin-antd/src/screens/controls.test.ts`, `e2e/forms.spec.ts` (new, for a person outside of UTC), `e2e/fixtures/crm/index.js`.

**Interfaces:** `fromControl(field: MetaField, value: unknown, before?: unknown): unknown`, where `before` is the value of the API that the control started from.

- [x] Unit tests with `process.env.TZ = 'Asia/Ho_Chi_Minh'`, set in the project of vitest or in a child process: `toControl(datetime, '2026-06-01T10:00:00.000Z')` is `'2026-06-01T17:00'`; `fromControl(datetime, '2026-06-01T17:00')` is `'2026-06-01T10:00:00.000Z'`; with `before` `'2026-06-01T10:00:42.123Z'` and an unchanged control the value is `before`.
- [x] Browser test `UI-11 a date and time does not move when another field is saved`, with `timezoneId: 'Asia/Ho_Chi_Minh'`: open, change the note, save, twice; the API still answers `10:00:00.000Z`. The save bar is not shown on opening.
- [x] Change: `toControl` writes the local parts of the date. `fromControl` gives `before` back when `toControl(field, before) === value`. The callers in `FormScreen.tsx`, `Lines.tsx` and `moves.tsx` pass `before`.
- [x] The changeset says that the instants which were saved in the admin outside of UTC may be shifted, and that the audit log has the values before.

### Task U2: a control for money

**Files:** `packages/admin-antd/src/screens/controls.tsx`, `packages/admin-antd/src/lib/cells.ts`, tests beside them, `e2e/screens.spec.ts`.

- [x] Tests: `toControl(money, { amount: '1500000', currency: 'VND' })` is `'1500000'`; `fromControl(money, '2000000')` is `{ amount: '2000000' }` (the currency is optional in a write); an empty control is `null`; an unchanged one gives `before` back. A cell shows `formatMoney(locale, amount, currency)`.
- [x] Browser test `UI-11 an amount of money is shown and changed in the form`.
- [x] Change: `Control` draws the widget `money` as an `InputNumber` with `stringMode` and the currency as its suffix. No JavaScript number ever holds the amount.

### Task U3: keeping my changes keeps the lines of others

**Files:** `packages/admin-core/src/inline.ts`, test `inline.test.ts`; `packages/admin-antd/src/screens/FormScreen.tsx`; `e2e/screens.spec.ts`.

**Interfaces:** `reapplyLines(inline: MetaInline, base: readonly Line[], mine: readonly Line[], theirs: readonly Line[]): { lines: Line[]; conflicts: LineConflict[] }`

- [x] Tests: a line that others added stays; one that I added stays; one that I removed goes, unless others changed it, which is a conflict; one that others removed and I did not touch goes; a field that both changed keeps mine and is in `conflicts`.
- [x] Browser test `UI-18 keeping my changes does not delete the line that another person added`: the API answers both lines after the save.
- [x] Change: on a 412 the form reads the record again, with its lines, before it shows the conflict. `keepMine` uses `reapply` for the fields and `reapplyLines` for the lines, against that read. The table of differences names the collections that differ.

### Task U4: a move of the state keeps the lines

**Files:** `packages/admin-antd/src/screens/FormScreen.tsx` (`moveHere`), `e2e/screens.spec.ts`.

- [x] Browser test `UI-13 the lines stay after a move of the state`: a ticket with one line; close it, change the title, press "Discard": the line is there, and the title is the one of the server.
- [x] Change: after the transition the form keeps the collections of the old `base`, which the move did not change, takes the other fields of the answer, and removes the queries `['row', entity.name, id]`. Unsaved changes of the person stay.

### Task U5: a record is not opened from an old copy

**Files:** `packages/admin-antd/src/screens/FormScreen.tsx` (`FormScreen`), `packages/admin-antd/src/screens/moves.tsx`, `e2e/screens.spec.ts`.

- [x] Browser test `UI-18 a record that was opened before shows what it is now`: open, go back, another person changes the name, open again: the form shows the new name and a save answers 200.
- [x] Change: the query of the form has `gcTime: 0`, so a form always starts from an answer of the server. `useRowChanges` removes `['row', entity.name]` after a change.

### Task U6: a draft knows what it was made from

**Files:** `packages/admin-core/src/drafts.ts`, test `drafts.test.ts`; `packages/admin-antd/src/screens/FormScreen.tsx`; `e2e/screens.spec.ts`.

**Interfaces:** `saveDraft(storage, key, values, now, skip, record?: DraftRecord)` and `loadDraftRecord(storage, key, now): DraftRecord`, with `DraftRecord = { base?, lines?, baseLines? }`. `saveDraft` and `loadDraft` keep their signatures, because the plugin `pages` uses them. A draft of 1.1.0 loads with no `base`.

- [x] Tests: `base` and `lines` come back; a field in `skip` is in none of the three parts; an old draft loads; one over 100,000 characters is not kept.
- [x] Browser test `UI-17 a restored draft keeps what others saved since`: the draft changes the name, another person changes `visits` and the note; after "Restore" and a save all three hold.
- [x] Change: "Restore" runs `reapply(draft.base, draft.values, initial)`, and `reapplyLines` for the lines, and shows the conflicts in the table of U3. With no `base` it says that the record may have changed since. A change of lines alone keeps a draft too. A collection with a field that is personal or encrypted is not kept.

### Task U7: a problem of a line is shown at the line

**Files:** `packages/admin-antd/src/screens/controls.tsx` (`problemFields`), `Lines.tsx`, `FormScreen.tsx`, test `controls.test.ts`, `e2e/screens.spec.ts`.

**Interfaces:** `lineProblemsOf(problems, collections: readonly string[]): { collection: string; index: number; field: string | undefined; message: string }[]`

- [x] Tests: `body.notes.3.text` is `{ collection: 'notes', index: 3, field: 'text' }`; `body.notes` has no field and goes above the table.
- [x] Browser test `UI-11 a line that the server refuses says why`, with a mocked 400.
- [x] Change: `LinesEditor` takes these problems and draws them where it draws its own. A problem that has no field on the screen is told in a message, so none is ever silent. The first field with a problem gets the focus.

### Task U8: the list keeps its place

**Files:** `packages/admin-core/src/lists.ts`, test `lists.test.ts`; `packages/admin-antd/src/screens/ListScreen.tsx`, `FormScreen.tsx`; `e2e/screens.spec.ts`.

**Interfaces:** `SavedView` gains `page?: number` and `pageSize?: number`, which `viewToSearch` and `viewFromSearch` write and read and `sameView` ignores; `MAX_DEPTH = 10_000`; `lastPage(total: number, pageSize: number): number`, never deeper than `MAX_DEPTH` rows.

- [x] Tests: page 1 and the default size are not in the address; `lastPage(10126, 25)` is `400`; `lastPage(0, 25)` is `1`.
- [x] Browser tests: Back from a record opens the page it was opened from; a save returns to the list with its filters and its page; deleting the last row of a page shows the page before; choosing on two pages holds both; a refetch that fails keeps the rows and says so above them.
- [x] Change: the page is in the address. A filter pushes an entry of the history, and a page replaces it. The form goes back to the address that it was opened from, else to the list. The pager stops at `lastPage`, and a sentence says to filter when there are more. The list uses `useSelection`, and `DataList` draws the error over the rows.

### Task U9: one way to search and filter a list

**Files:** `packages/admin-antd/src/screens/ListScreen.tsx`, `packages/admin-antd/src/components/FilterBar.tsx`, `e2e/screens.spec.ts`, `docs/modules/admin-ux.md`.

- [x] Browser tests: an entity with `searchable` has a search box that filters by `q`, and `/` moves the focus to it; one without has none; a filter by a date takes a date from a picker; a filter "one of" picks its choices by name; a relation filter names the record in its tag (R2); a second filter with the same field and operator replaces the first; a day chosen for a `dateTime` finds the whole day of the person.
- [x] Change: the private `FilterBar` of `ListScreen` goes. The search and the choices of `oneOf`, boolean and relation fields are in the shared one, and the other conditions are behind "More filters". The saved views become one button, as on the Users screen, so that they do not stand before the search. `q` is part of `SavedView`.

### Task U10: a conflict and an error speak the language of the person

**Files:** `packages/admin-antd/src/screens/FormScreen.tsx`, `packages/admin-core/src/validation.ts`, `packages/admin-core/src/lists.ts` (`filterProblem`), the messages in three languages, tests beside them.

- [x] Tests: a conflict shows no UUID: the name when a plugin gives one, else `conflict.unknownUser`; the time is in the zone of the browser. `filterProblem` gives a key and values, not a sentence. `HTTP_CONFLICT`, `HTTP_FORBIDDEN`, `HTTP_VALIDATION_FAILED`, `DATA_VERSION_STALE` and `HTTP_INTERNAL` have a text in en, vi and zh; another code shows the text of the server.
- [x] Change: `errorText(t, error)` in `admin-core` maps a code to a message, and every `message.error(error.message)` of the screens uses it.

### Task U11: a queued bulk change tells how it ended

**Files:** `packages/admin-core/src/client.ts`, `packages/admin-antd/src/screens/moves.tsx`, tests beside them, `e2e/screens.spec.ts`.

- [x] Test `API-14 a bulk change of 101 rows ends with its result`: the notice names how many rows changed and how many failed, with the reasons, and the list is read again.
- [x] Change: ask `/api/v1/_jobs/:id` with the waits of `backoffMs` until it is `done` or `dead`, as `useExportRun` does for an export. Leaving the page stops the asking and not the job.

### Task U12: small things

**Files:** `plugins/media/src/admin/lib/rules.ts`, test `rules.test.ts`; `packages/admin-antd/src/app/app.css`; `e2e/frame.spec.ts`.

- [x] Test `MED-01 a name keeps its letters`: `Báo cáo quý.pdf` is `Bao cao quy.pdf`, `Đơn đặt hàng.pdf` is `Don dat hang.pdf`, `报告.pdf` is `file.pdf`. The route takes single spaces between words (`FILENAME` in `plugins/media/src/routes/files.ts`).
- [x] Change: remove the marks (`\p{M}`) after `NFKD`, map `đ` and `Đ` to `d` and `D`, and keep the extension when nothing else is left. To keep the original name for display needs a column, so that is a proposal and not part of this task.
- [x] The title in the header of a phone ends in "…": the `li` has `overflow: hidden`, and its `ol` and link also need `min-width: 0`.

## Not reviewed

The editor of content, the wizard of imports beyond its engine, the admin parts of pages, menus, SEO, privacy, webhooks and workflows, the public site, Firefox and WebKit, and a real screen reader.
