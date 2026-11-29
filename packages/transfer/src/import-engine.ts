/**
 * BieberKit
 *
 * @file        packages/transfer/src/import-engine.ts
 * @description The jobs of an import: reading the file, the dry run of every row and the run, each as the person who asked, in turns that a second delivery or a cancel cannot repeat (IO-02, IO-03, IO-05, Q-01, Q-10).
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

import * as z from 'zod/mini';
import { emitEvent, recordAudit, runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import { defineJob } from '@bieberkit/queue';
import type { JobContext, JobDef } from '@bieberkit/queue';
import type {
  ImportColumn,
  ImportContext,
  ImportOutcome,
  ImportPolicy,
  ImportTransaction,
  TransferContext,
  TransferDef,
  TransferImport,
} from './contract.ts';
import { asAsker, ATTEMPTS, breathe, contextFor, endOf, Stop, storageOf, limitOf } from './engine.ts';
import type { EngineOptions } from './engine.ts';
import { DEFAULT_MAX_FILE_BYTES, display, failedRows, newPath, putPrivate, sha256Of, tableOf } from './import-file.ts';
import type { FileRow, FileTable } from './import-file.ts';
import { suggestMapping } from './mapping.ts';
import type { Mapping } from './mapping.ts';
import { Transfer, TransferImportState, TransferProblem } from './tables.ts';
import type { TransferImportRow, TransferRow } from './tables.ts';
import { labelOf, problemsOf, sentenceOf } from './translate.ts';
import type { Problem } from './translate.ts';
import { valueOf } from './values.ts';

export const IMPORT_JOBS = {
  inspect: { name: 'transfer.import.inspect', event: 'transfer.import.inspect.requested', state: 'inspecting' },
  check: { name: 'transfer.import.check', event: 'transfer.import.check.requested', state: 'checking' },
  run: { name: 'transfer.import.run', event: 'transfer.import.run.requested', state: 'running' },
} as const;

export type ImportStep = keyof typeof IMPORT_JOBS;

/** A turn of a job works about this long, and then queues the rest. */
const TURN_MS = 60_000;
/** The rights are asked again after this many rows. */
const RECHECK_ROWS = 100;
const SAMPLE_ROWS = 20;
const SAMPLE_CELL = 200;
const DEFAULT_MAX_ROWS = 50_000;

export const POLICIES: readonly ImportPolicy[] = ['skip', 'overwrite', 'fail'];

/** The policies that the caller may import this with now. None when they may not import it. */
export async function policiesOf(def: TransferImport, context: TransferContext): Promise<readonly ImportPolicy[]> {
  if (def.policies !== undefined) return def.policies(context);
  return (await context.can(def.permission)) ? POLICIES : [];
}

/** The columns that the caller may write. */
export async function writableOf(def: TransferImport, context: TransferContext): Promise<readonly ImportColumn[]> {
  const writable = await def.writable?.(context);
  return def.columns.filter((column) => writable === undefined || writable.has(column.key));
}

export const mappingOf = (text: string | null | undefined): Mapping =>
  z.record(z.string(), z.number()).parse(JSON.parse(text ?? '{}'));

/** The roll back of a row of the dry run. */
class DryRun extends Error {}
/** The import was cancelled, or another worker has the row. */
class Stopped extends Error {}

interface Prepared {
  readonly values: Readonly<Record<string, unknown>>;
  readonly problems: readonly Problem[];
}

function valuesOf(
  columns: readonly ImportColumn[],
  mapping: Mapping,
  row: FileRow,
  language: string | null | undefined,
): Prepared {
  const values: Record<string, unknown> = {};
  const problems: Problem[] = [];
  for (const column of columns) {
    const at = Object.hasOwn(mapping, column.key) ? mapping[column.key] : undefined;
    if (at === undefined) continue;
    const found = valueOf(column.kind, row.cells[at] ?? null);
    if ('problem' in found) {
      const message = sentenceOf(found.problem, {}, language) ?? found.problem;
      problems.push({ column: column.key, code: 'TRANSFER_CELL_INVALID', message });
    } else if (found.value !== undefined) values[column.key] = found.value;
  }
  return { values, problems };
}

const plainKey = (value: unknown): string | undefined =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;

/** The rows whose key an earlier row of the file has already. */
function duplicatesOf(
  def: TransferImport,
  columns: readonly ImportColumn[],
  mapping: Mapping,
  table: FileTable,
): Set<number> {
  const seen = new Set<string>();
  const duplicates = new Set<number>();
  const { key } = def;
  if (key === undefined) return duplicates;
  for (const row of table.rows) {
    // Only the values count here, so the language of the problems does not.
    const { values } = valuesOf(columns, mapping, row, undefined);
    const value = def.keyOf === undefined ? plainKey(values[key]) : def.keyOf(values);
    if (value === undefined) continue;
    if (seen.has(value)) duplicates.add(row.number);
    else seen.add(value);
  }
  return duplicates;
}

interface Loaded {
  readonly row: TransferRow;
  readonly state: TransferImportRow;
}

async function load(options: EngineOptions, id: string): Promise<Loaded | undefined> {
  return runInUnitOfWork(options.db, async (em) => {
    const row = await em.findOne(Transfer, { id });
    const state = row === null ? null : await em.findOne(TransferImportState, { transferId: id });
    return row === null || state === null ? undefined : { row, state };
  });
}

const formatOf = (row: TransferRow): 'csv' | 'xlsx' => (row.format === 'xlsx' ? 'xlsx' : 'csv');

/** The file that was confirmed, read again, only when it is still the same. */
async function readSource(options: EngineOptions, loaded: Loaded): Promise<FileTable> {
  const { row, state } = loaded;
  const storage = storageOf(options.services().storage, row.tenant);
  const path = row.filePath ?? '';
  if (path === '' || !(await storage.exists(path))) throw new Stop('TRANSFER_FILE_CHANGED');
  const bytes = await storage.get(path);
  if (sha256Of(bytes) !== state.sha256) throw new Stop('TRANSFER_FILE_CHANGED');
  const [maxFileBytes, maxRows] = await Promise.all([
    limitOf(options.maxFileBytes, DEFAULT_MAX_FILE_BYTES),
    limitOf(options.maxRows, DEFAULT_MAX_ROWS),
  ]);
  return tableOf(bytes, formatOf(row), { xlsx: options.xlsx, maxFileBytes, maxRows });
}

interface Allowed {
  readonly def: TransferDef;
  readonly imports: TransferImport;
  readonly context: TransferContext;
  readonly policies: readonly ImportPolicy[];
  readonly columns: readonly ImportColumn[];
}

/** Asks again what the person may do: their account, the permission, the policy and every mapped column (Q-10). */
async function allowed(
  options: EngineOptions,
  loaded: Loaded,
  job: Pick<JobContext, 'requestId' | 'log'>,
): Promise<Allowed> {
  const { row, state } = loaded;
  const context = contextFor(options, row, job);
  const def = options.definitions.get(row.definition);
  const imports = def?.import;
  if (def === undefined || imports === undefined) throw new Stop('TRANSFER_UNKNOWN');
  const { principal } = context;
  if (principal === undefined || (options.active !== undefined && !(await options.active(principal))))
    throw new Stop('TRANSFER_FORBIDDEN');
  const policies = await policiesOf(imports, context);
  if (policies.length === 0) throw new Stop('TRANSFER_FORBIDDEN');
  const columns = await writableOf(imports, context);
  if (state.phase === 'check' || state.phase === 'run') {
    const writable = new Set(columns.map((column) => column.key));
    const policy = POLICIES.find((candidate) => candidate === state.policy);
    if (policy === undefined || !policies.includes(policy)) throw new Stop('TRANSFER_FORBIDDEN');
    if (!Object.keys(mappingOf(state.mappingText)).every((key) => writable.has(key)))
      throw new Stop('TRANSFER_FORBIDDEN');
  }
  return { def, imports, context, policies, columns };
}

async function inspect(options: EngineOptions, loaded: Loaded, job: JobContext): Promise<void> {
  await asAsker(loaded.row, async (requestId) => {
    const { columns } = await allowed(options, loaded, { requestId, log: job.log });
    const table = await readSource(options, loaded);
    const sample = table.rows
      .slice(0, SAMPLE_ROWS)
      .map((row) => table.headers.map((_header, at) => display(row.cells[at] ?? null).slice(0, SAMPLE_CELL)));
    await runInTransaction(options.db, async (em) => {
      const moved = await em.nativeUpdate(
        Transfer,
        { id: loaded.row.id, state: 'inspecting' },
        { state: 'uploaded', rowCount: table.rows.length },
      );
      if (moved === 0) return;
      await em.nativeUpdate(
        TransferImportState,
        { transferId: loaded.row.id },
        {
          headersText: JSON.stringify(table.headers),
          sampleText: JSON.stringify(sample),
          mappingText: JSON.stringify(suggestMapping(columns, table.headers)),
        },
      );
    });
  });
}

type Counted = 'createdCount' | 'updatedCount' | 'skippedCount' | 'failedCount';
const COUNTER: Readonly<Record<ImportOutcome, Counted>> = {
  created: 'createdCount',
  updated: 'updatedCount',
  skipped: 'skippedCount',
};

/** What a turn knows of its import as it goes. The counters are written with the checkpoint, so they never run apart. */
interface Turn {
  readonly options: EngineOptions;
  readonly loaded: Loaded;
  readonly phase: 'check' | 'run';
  readonly counts: Record<Counted, number>;
}

/** Moves the checkpoint over one row, only from the row before and only while this phase runs. */
async function move(turn: Turn, em: ImportTransaction, at: number, counter: Counted | undefined): Promise<void> {
  const changes: Partial<TransferImportRow> = { processed: at + 1 };
  if (counter !== undefined) changes[counter] = turn.counts[counter] + 1;
  const moved = await em.nativeUpdate(
    TransferImportState,
    { transferId: turn.loaded.row.id, processed: at, phase: turn.phase },
    changes,
  );
  if (moved === 0) throw new Stopped();
}

const counted = (turn: Turn, counter: Counted | undefined): void => {
  if (counter !== undefined) turn.counts[counter] += 1;
};

async function pass(turn: Turn, at: number, counter?: Counted): Promise<void> {
  await runInTransaction(turn.options.db, (em) => move(turn, em, at, counter));
  counted(turn, counter);
}

async function fail(turn: Turn, at: number, row: FileRow, problems: readonly Problem[]): Promise<void> {
  await runInTransaction(turn.options.db, async (em) => {
    await move(turn, em, at, 'failedCount');
    for (const problem of problems)
      em.create(TransferProblem, { transferId: turn.loaded.row.id, row: row.number, ...problem });
    await em.flush();
  });
  counted(turn, 'failedCount');
}

interface Rows {
  readonly allowed: Allowed;
  readonly mapping: Mapping;
  readonly duplicates: ReadonlySet<number>;
}

const contextWith = (rows: Rows, policy: ImportPolicy): ImportContext => ({ ...rows.allowed.context, policy });

/** The dry run of one row: the write itself, rolled back at its end. */
async function checkRow(turn: Turn, rows: Rows, at: number, row: FileRow): Promise<void> {
  const { imports, columns } = rows.allowed;
  const policy = POLICIES.find((candidate) => candidate === turn.loaded.state.policy) ?? 'fail';
  const { language } = turn.loaded.row;
  const prepared = valuesOf(columns, rows.mapping, row, language);
  let { problems } = prepared;
  if (problems.length === 0 && rows.duplicates.has(row.number))
    problems = [
      {
        ...(imports.key === undefined ? {} : { column: imports.key }),
        code: 'TRANSFER_DUPLICATE_KEY',
        message: sentenceOf('TRANSFER_DUPLICATE_KEY', {}, language) ?? 'TRANSFER_DUPLICATE_KEY',
      },
    ];
  if (problems.length === 0) {
    const rollback = new DryRun();
    try {
      await imports.write(prepared.values, contextWith(rows, policy), () => Promise.reject(rollback));
    } catch (error) {
      if (error !== rollback) {
        const refused = problemsOf(error, language, imports.messages);
        if (refused === undefined) throw error;
        problems = refused;
      }
    }
  }
  if (problems.length === 0) await pass(turn, at);
  else await fail(turn, at, row, problems);
}

async function runRow(turn: Turn, rows: Rows, at: number, row: FileRow): Promise<void> {
  const { imports, columns } = rows.allowed;
  const policy = POLICIES.find((candidate) => candidate === turn.loaded.state.policy) ?? 'fail';
  const { language } = turn.loaded.row;
  const { values } = valuesOf(columns, rows.mapping, row, language);
  let written: ImportOutcome | undefined;
  try {
    const outcome = await imports.write(values, contextWith(rows, policy), async (em, done) => {
      await move(turn, em, at, COUNTER[done]);
      written = done;
    });
    if (written === undefined) await pass(turn, at, COUNTER[outcome]);
    else counted(turn, COUNTER[written]);
  } catch (error) {
    if (error instanceof Stopped) throw error;
    const problems = problemsOf(error, language, imports.messages);
    if (problems === undefined) throw error;
    await fail(turn, at, row, problems);
  }
}

/** The name of a column as a person knows it: its label in their language. A part of a value follows after a point. */
const namesOf =
  (columns: readonly ImportColumn[], language: string | null | undefined) =>
  (path: string): string => {
    const [key = '', ...parts] = path.split('.');
    const label = columns.find((column) => column.key === key)?.label ?? {};
    return [labelOf(label, language ?? undefined, key), ...parts].join('.');
  };

/** The rows that the dry run refused, with why, each column named by `named`. A run leaves them out. */
async function refusedRows(
  options: EngineOptions,
  id: string,
  named: (column: string) => string = String,
): Promise<Map<number, string>> {
  const problems = await runInUnitOfWork(options.db, (em) =>
    em.find(TransferProblem, { transferId: id }, { orderBy: { row: 'asc', id: 'asc' } }),
  );
  const reasons = new Map<number, string>();
  for (const problem of problems) {
    const text = problem.column == null ? problem.message : `${named(problem.column)}: ${problem.message}`;
    const before = reasons.get(problem.row);
    reasons.set(problem.row, before === undefined ? text : `${before}; ${text}`);
  }
  return reasons;
}

/** Writes the file of the failed rows, and gives its path, or none when every row passed. */
async function writeFailed(options: EngineOptions, loaded: Loaded, table: FileTable): Promise<string | undefined> {
  const { row } = loaded;
  const columns = options.definitions.get(row.definition)?.import?.columns ?? [];
  const reasons = await refusedRows(options, row.id, namesOf(columns, row.language));
  // Without a failure there is no file. A run has the failures of its dry run too, so it has one when the dry run had.
  if (reasons.size === 0) return undefined;
  const format = formatOf(row);
  const body = await failedRows(table, reasons, format, { xlsx: options.xlsx, language: row.language });
  const path = newPath(`errors.${format}`);
  // The path is kept before the file is written, so that a prune or a cancel finds the file of a job that died.
  await runInUnitOfWork(options.db, (em) =>
    em.nativeUpdate(TransferImportState, { transferId: row.id }, { failedPath: path }),
  );
  const storage = storageOf(options.services().storage, row.tenant);
  await putPrivate(storage, path, body);
  // The file of the dry run, which this one takes the place of.
  const before = loaded.state.failedPath;
  if (before != null && (await storage.exists(before))) await storage.delete(before);
  return path;
}

export const auditData = (
  row: Pick<TransferRow, 'definition' | 'format'>,
  state: TransferImportRow,
): Record<string, unknown> => ({
  definition: row.definition,
  format: row.format,
  policy: state.policy,
  created: state.createdCount,
  updated: state.updatedCount,
  skipped: state.skippedCount,
  failed: state.failedCount,
});

/** The audit entry of a run that ended: who, what kind of data and how many, never a value (IO-05). */
export async function auditImport(em: ImportTransaction, row: TransferRow): Promise<void> {
  const state = await em.findOne(TransferImportState, { transferId: row.id }, { refresh: true });
  if (state?.runAt == null) return;
  recordAudit(em, { action: 'transfer.import', entity: row.definition, recordId: row.id, data: auditData(row, state) });
}

async function finish(options: EngineOptions, loaded: Loaded, table: FileTable): Promise<void> {
  const { row, state } = loaded;
  const phase = state.phase === 'run' ? 'run' : 'check';
  const failed = await writeFailed(options, loaded, table);
  const kept = await runInTransaction(options.db, async (em) => {
    const moved = await em.nativeUpdate(
      Transfer,
      { id: row.id, state: IMPORT_JOBS[phase].state },
      phase === 'check' ? { state: 'checked' } : { state: 'done', finishedAt: new Date() },
    );
    if (moved === 0) return false;
    if (phase === 'run') await auditImport(em, row);
    await em.flush();
    return true;
  });
  // Cancelled while the file was made.
  if (!kept && failed !== undefined) await storageOf(options.services().storage, row.tenant).delete(failed);
}

/** One turn of a dry run or a run: rows from the checkpoint on, for a while, and the rest in the next turn. */
async function work(options: EngineOptions, loaded: Loaded, step: 'check' | 'run', job: JobContext): Promise<void> {
  const { row, state } = loaded;
  const table = await asAsker(row, () => readSource(options, loaded));
  const turn: Turn = {
    options,
    loaded,
    phase: step,
    counts: {
      createdCount: state.createdCount,
      updatedCount: state.updatedCount,
      skippedCount: state.skippedCount,
      failedCount: state.failedCount,
    },
  };
  const skipped = step === 'run' ? new Set((await refusedRows(options, row.id)).keys()) : new Set<number>();
  const since = Date.now();
  const most = options.rowsPerTurn ?? Number.POSITIVE_INFINITY;
  let at = state.processed;
  let done = 0;
  const goOn = (): boolean => at < table.rows.length && done < most && Date.now() - since < TURN_MS;
  // Of the whole file, so once for a turn.
  let duplicates: ReadonlySet<number> | undefined;
  do {
    // The rights are read again for each part, with a request of its own.
    await asAsker(row, async (requestId) => {
      const permitted = await allowed(options, loaded, { requestId, log: job.log });
      const mapping = mappingOf(state.mappingText);
      duplicates ??= duplicatesOf(permitted.imports, permitted.columns, mapping, table);
      const rows: Rows = { allowed: permitted, mapping, duplicates };
      for (let part = 0; part < RECHECK_ROWS && goOn(); part += 1) {
        const line = table.rows[at];
        if (line === undefined) break;
        // A row that the dry run refused only moves the checkpoint: it is counted and said already.
        if (step === 'check') await checkRow(turn, rows, at, line);
        else if (skipped.has(line.number)) await pass(turn, at);
        else await runRow(turn, rows, at, line);
        at += 1;
        done += 1;
        await breathe();
      }
    });
  } while (goOn());
  if (at >= table.rows.length) {
    await asAsker(row, () => finish(options, loaded, table));
    return;
  }
  await runInTransaction(options.db, async (em) => {
    if ((await em.count(Transfer, { id: row.id, state: IMPORT_JOBS[step].state })) === 0) return;
    emitEvent(em, { name: IMPORT_JOBS[step].event, payload: { id: row.id } });
    await em.flush();
  });
}

async function fails(options: EngineOptions, loaded: Loaded, step: ImportStep, code: string): Promise<void> {
  await asAsker(loaded.row, () =>
    runInTransaction(options.db, async (em) => {
      const moved = await em.nativeUpdate(
        Transfer,
        { id: loaded.row.id, state: IMPORT_JOBS[step].state },
        { state: 'failed', errorCode: code, finishedAt: new Date() },
      );
      if (moved === 0) return;
      // What a run wrote before it ended stays, so it is said.
      if (step === 'run') await auditImport(em, loaded.row);
      await em.flush();
    }),
  );
}

async function handle(options: EngineOptions, step: ImportStep, id: string, job: JobContext): Promise<void> {
  const loaded = await load(options, id);
  // Delivered again after the step ended, or cancelled or removed while it waited (Q-01).
  if (loaded === undefined || loaded.row.state !== IMPORT_JOBS[step].state) return;
  try {
    if (step === 'inspect') await inspect(options, loaded, job);
    else await work(options, loaded, step, job);
  } catch (error) {
    if (error instanceof Stopped) return;
    const code = endOf(error) ?? (job.attempt >= ATTEMPTS ? 'TRANSFER_FAILED' : undefined);
    if (code === undefined) throw error;
    await fails(options, loaded, step, code);
    if (code === 'TRANSFER_FAILED') throw error;
  }
}

export function importJob(options: EngineOptions, step: ImportStep): JobDef<{ id: string }> {
  return defineJob<{ id: string }>({
    name: IMPORT_JOBS[step].name,
    queue: 'reports',
    input: z.object({ id: z.string() }),
    attempts: ATTEMPTS,
    timeoutMs: 15 * 60_000,
    handler: (input, context) => handle(options, step, input.id, context),
  });
}
