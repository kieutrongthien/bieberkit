/**
 * BieberKit
 *
 * @file        packages/workflows/src/engine.ts
 * @description The engine of the workflows: runs stored in the database, one turn at a time, with retry, compensation in reverse, cancel and waits that hold no worker (WF-02 to WF-05).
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

import { AsyncLocalStorage } from 'node:async_hooks';
import { requestContext } from '@bieberkit/core';
import type { Logger } from '@bieberkit/core';
import { uuid7 } from '@bieberkit/data';
import type { SchemaValue } from '@bieberkit/data';
import { currentTenantId, rawKysely, retryOnDeadlock, runAsTenant } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { TERMINAL_STATUSES, workflowError } from './contract.ts';
import type {
  RunPage,
  RunQuery,
  RunStatus,
  Step,
  StepContext,
  StepRecord,
  WorkflowDef,
  WorkflowEngine,
  WorkflowRun,
  WorkflowRunSummary,
} from './contract.ts';
import { RUNS_TABLE, STEPS_TABLE } from './tables.ts';

export interface WorkflowEngineOptions {
  readonly db: Database;
  /** The workflows of the project. A name that comes twice stops the engine. */
  readonly workflows: readonly WorkflowDef<never>[];
  readonly logger: Logger;
  /** Asks for a turn of the run, as a job does. The jobs of `createWorkflows` give a queue dispatch. */
  readonly dispatch: (runId: string) => Promise<void>;
  /** The clock. Defaults to `Date.now`. */
  readonly now?: () => number;
}

/** A run that no job has touched for this long, and is not waiting for a time, is handed to the jobs again by the sweep. */
const STALE_MS = 300_000;
/** The time after a try that its lease holds, so that the timeout of the try always comes first. */
const LEASE_MARGIN_MS = 30_000;
const SWEEP_LIMIT = 500;
const DEFAULT_PAGE = 20;
const MAX_PAGE = 100;
const CANCEL_TRIES = 3;

interface RunRow {
  readonly id: string;
  readonly tenantId: string;
  readonly workflow: string;
  readonly status: RunStatus;
  readonly input: string;
  readonly stepIndex: number;
  readonly outputs: string;
  readonly attempt: number;
  readonly wakeAt: number | null;
  readonly waitEvent: string | null;
  readonly error: string | null;
  readonly cancelled: boolean;
  readonly version: number;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly finishedAt: number | null;
}

/** The columns that a turn changes. The version, the update time and the history row are added by `commit`. */
interface Patch {
  status?: RunStatus;
  step_index?: number;
  outputs?: string;
  attempt?: number;
  wake_at?: number | null;
  wait_event?: string | null;
  error?: string | null;
  cancelled?: number;
  finished_at?: number | null;
}

interface History {
  readonly step: string;
  readonly phase: 'run' | 'compensate';
  readonly attempt: number;
  readonly outcome: 'ok' | 'error';
  readonly error?: string;
}

const numberOrNull = (value: unknown): number | null => (value === null || value === undefined ? null : Number(value));
const textOrNull = (value: unknown): string | null => (typeof value === 'string' ? value : null);

const STATUSES: readonly RunStatus[] = [...TERMINAL_STATUSES, 'running', 'waiting', 'compensating'];

function statusOf(value: unknown): RunStatus {
  const found = STATUSES.find((status) => status === value);
  if (found === undefined) {
    throw workflowError(
      'WORKFLOW_RUN_STATE',
      500,
      'A run has a status that no version knows.',
      'Do not write the table by hand.',
    );
  }
  return found;
}

function rowOf(raw: Record<string, unknown>): RunRow {
  return {
    id: String(raw['id']),
    tenantId: String(raw['tenant_id']),
    workflow: String(raw['workflow']),
    status: statusOf(raw['status']),
    input: String(raw['input']),
    stepIndex: Number(raw['step_index']),
    outputs: String(raw['outputs']),
    attempt: Number(raw['attempt']),
    wakeAt: numberOrNull(raw['wake_at']),
    waitEvent: textOrNull(raw['wait_event']),
    error: textOrNull(raw['error']),
    cancelled: Number(raw['cancelled']) === 1,
    version: Number(raw['version']),
    createdAt: Number(raw['created_at']),
    updatedAt: Number(raw['updated_at']),
    finishedAt: numberOrNull(raw['finished_at']),
  };
}

const parse = (text: string): unknown => JSON.parse(text);
const objectOf = (text: string): Record<string, unknown> => {
  const value = parse(text);
  return typeof value === 'object' && value !== null ? { ...value } : {};
};

function summaryOf(row: RunRow): WorkflowRunSummary {
  return {
    id: row.id,
    workflow: row.workflow,
    status: row.status,
    input: parse(row.input),
    stepIndex: row.stepIndex,
    outputs: objectOf(row.outputs),
    attempt: row.attempt,
    wakeAt: row.wakeAt,
    waitEvent: row.waitEvent,
    error: row.error,
    version: row.version,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    finishedAt: row.finishedAt,
  };
}

const tenantOfCaller = (): string => currentTenantId() ?? '';

/** The tenant that this process uses where none is named: the default one of a project with one tenant (CFG-11), else none. */
const processTenant = (): string | undefined => requestContext.run({ requestId: uuid7() }, currentTenantId);

/** The tenant that a run names to its steps: none for a run with none, nor for one of the default tenant of the process. */
const namedTenantOf = (row: RunRow): string | undefined =>
  row.tenantId === '' || row.tenantId === processTenant() ? undefined : row.tenantId;

/**
 * Runs `fn` as the run. A run of the default tenant names no tenant, as a request of such a project does, so that it has the roles and
 * the settings of that request, however its job was queued (ADR 0041). The data layer uses the default tenant all the same.
 */
const asTenantOf = <T>(row: RunRow, fn: () => Promise<T>): Promise<T> => {
  // A run with no tenant keeps what its job carries.
  if (row.tenantId === '') return fn();
  const named = namedTenantOf(row);
  if (named !== undefined) return runAsTenant(named, fn);
  const { tenantId: _default, ...unnamed } = requestContext.get() ?? { requestId: uuid7() };
  return requestContext.run(unnamed, fn);
};

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Checks an input against its schema and gives what the schema made of it. */
async function checkInput(workflow: string, schema: SchemaValue, input: unknown): Promise<unknown> {
  const standard: unknown = Reflect.get(schema, '~standard');
  const validate: unknown =
    typeof standard === 'object' && standard !== null ? Reflect.get(standard, 'validate') : undefined;
  if (typeof validate !== 'function') {
    throw workflowError(
      'WORKFLOW_INPUT_INVALID',
      500,
      `The input schema of ${workflow} cannot be run.`,
      'Use a Zod schema.',
    );
  }
  const result: unknown = await Reflect.apply(validate, standard, [input]);
  if (typeof result !== 'object' || result === null) return input;
  const issues: unknown = Reflect.get(result, 'issues');
  if (Array.isArray(issues) && issues.length > 0) {
    const text = issues
      .map((issue: unknown) =>
        typeof issue === 'object' && issue !== null ? String(Reflect.get(issue, 'message')) : '',
      )
      .join('; ');
    throw workflowError(
      'WORKFLOW_INPUT_INVALID',
      400,
      `The input of ${workflow} is not valid: ${text}`,
      'Send the input that the workflow declares.',
    );
  }
  return 'value' in result ? Reflect.get(result, 'value') : input;
}

/**
 * The workflow engine on the database of the project (ADR 0063). Every state of a run is a row: a process that dies loses a turn
 * and nothing else, and any engine over the same database goes on. A turn claims the run with a compare-and-set on its version,
 * so two workers that meet on one run save one result.
 */
export function createWorkflowEngine(options: WorkflowEngineOptions): WorkflowEngine {
  const registry = new Map<string, WorkflowDef<never>>();
  for (const workflow of options.workflows) {
    if (registry.has(workflow.name)) {
      throw workflowError(
        'WORKFLOW_DEFINITION_INVALID',
        500,
        `The workflow ${workflow.name} is declared twice.`,
        'Give each workflow one name, in one module.',
      );
    }
    registry.set(workflow.name, workflow);
  }
  // A run that waits for an event is read only for the events that some workflow waits for, so other events cost no query.
  const awaited = new Set<string>();
  for (const workflow of registry.values()) {
    for (const step of workflow.steps) if (step.wait?.kind === 'event') awaited.add(step.wait.event);
  }

  const clock = options.now ?? Date.now;
  // The time that a sweep is told to use, for the work that it starts. Stored times are always the real clock.
  const pretend = new AsyncLocalStorage<number>();
  const due = (): number => pretend.getStore() ?? clock();

  let opened: ReturnType<typeof rawKysely> | undefined;
  const kysely = (): ReturnType<typeof rawKysely> => (opened ??= rawKysely(options.db));

  async function readById(runId: string): Promise<RunRow | undefined> {
    // The turn of a job knows the id of the run and no tenant: it reads the row by its key, and runs the step as the tenant of the row.
    const raw = await (await kysely()).selectFrom(RUNS_TABLE).selectAll().where('id', '=', runId).executeTakeFirst();
    return raw === undefined ? undefined : rowOf(raw);
  }

  async function readOwn(runId: string): Promise<RunRow> {
    const raw = await (
      await kysely()
    )
      .selectFrom(RUNS_TABLE)
      .selectAll()
      .where('id', '=', runId)
      .where('tenant_id', '=', tenantOfCaller())
      .executeTakeFirst();
    if (raw === undefined) {
      throw workflowError('WORKFLOW_RUN_NOT_FOUND', 404, `There is no run ${runId}.`, 'Check the id of the run.');
    }
    return rowOf(raw);
  }

  /** Writes the patch if the run is still at the version that the turn read, with the history row, in one transaction. */
  async function commit(row: RunRow, patch: Patch, history?: History): Promise<boolean> {
    const at = clock();
    const trx = await kysely();
    return retryOnDeadlock(() =>
      trx.transaction().execute(async (tx) => {
        const result = await tx
          .updateTable(RUNS_TABLE)
          .set({ ...patch, version: row.version + 1, updated_at: at })
          .where('id', '=', row.id)
          .where('tenant_id', '=', row.tenantId)
          .where('version', '=', row.version)
          .executeTakeFirst();
        if (Number(result.numUpdatedRows) !== 1) return false;
        if (history !== undefined) {
          const counted = await tx
            .selectFrom(STEPS_TABLE)
            .select((eb) => eb.fn.countAll().as('n'))
            .where('run_id', '=', row.id)
            .where('tenant_id', '=', row.tenantId)
            .executeTakeFirst();
          await tx
            .insertInto(STEPS_TABLE)
            .values({
              run_id: row.id,
              seq: Number(counted?.['n'] ?? 0) + 1,
              tenant_id: row.tenantId,
              step: history.step,
              phase: history.phase,
              attempt: history.attempt,
              outcome: history.outcome,
              error: history.error ?? null,
              at,
            })
            .execute();
        }
        return true;
      }),
    );
  }

  const contextOf = (
    row: RunRow,
    step: Step<never>,
    signal: AbortSignal = new AbortController().signal,
  ): StepContext<never> => {
    const tenantId = namedTenantOf(row);
    return {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      input: parse(row.input) as never,
      outputs: objectOf(row.outputs),
      runId: row.id,
      idempotencyKey: `${row.id}:${step.name}`,
      ...(tenantId === undefined ? {} : { tenantId }),
      log: options.logger.child({ workflow: row.workflow, run: row.id, step: step.name }),
      signal,
    };
  };

  /**
   * Takes the step for this worker: the run is written with a lease, which `turn` reads as a wait, so that no other worker runs the
   * step while the lease holds. The compare-and-set on the version means that of two workers one takes it. The lease is the time of a
   * try and a margin; after it, or when the process died, the sweep gives the run again (WF-03).
   */
  async function claim(row: RunRow, step: Step<never>): Promise<RunRow | undefined> {
    const wakeAt = clock() + step.timeoutMs + LEASE_MARGIN_MS;
    const won = await commit(row, { wake_at: wakeAt });
    return won ? { ...row, wakeAt, version: row.version + 1 } : undefined;
  }

  /** Runs one try, and fails it when it takes longer than the step allows. */
  async function within<T>(
    row: RunRow,
    step: Step<never>,
    work: (context: StepContext<never>) => Promise<T> | T,
  ): Promise<T> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        const error = new Error(`The step ${step.name} timed out after ${String(step.timeoutMs)} ms.`);
        controller.abort(error);
        reject(error);
      }, step.timeoutMs);
    });
    try {
      return await Promise.race([Promise.resolve().then(() => work(contextOf(row, step, controller.signal))), late]);
    } finally {
      clearTimeout(timer);
    }
  }

  /** The step is done: keep its output and go to the next step, or complete the run. */
  async function succeed(row: RunRow, def: WorkflowDef<never>, step: Step<never>, output: unknown): Promise<void> {
    const outputs = { ...objectOf(row.outputs), [step.name]: output ?? null };
    const last = row.stepIndex + 1 >= def.steps.length;
    const won = await commit(
      row,
      {
        outputs: JSON.stringify(outputs),
        step_index: row.stepIndex + 1,
        attempt: 0,
        wake_at: null,
        wait_event: null,
        status: last ? 'completed' : 'running',
        ...(last ? { finished_at: clock() } : {}),
      },
      { step: step.name, phase: 'run', attempt: row.attempt + 1, outcome: 'ok' },
    );
    if (won) {
      if (!last) await options.dispatch(row.id);
      return;
    }
    await salvage(row, step, outputs);
  }

  /**
   * A step finished, and the run changed while it ran. When that was a cancel, the step did its work, so it is kept as finished and
   * the run goes on to undo it with the steps before it. Any other change is a second worker's turn, and its result stands.
   */
  async function salvage(row: RunRow, step: Step<never>, outputs: Record<string, unknown>): Promise<void> {
    const fresh = await readById(row.id);
    if (fresh === undefined || !fresh.cancelled || fresh.stepIndex !== row.stepIndex) return;
    if (fresh.status !== 'running' && fresh.status !== 'waiting') return;
    const won = await commit(
      fresh,
      { outputs: JSON.stringify(outputs), status: 'compensating', attempt: 0, wake_at: null, wait_event: null },
      { step: step.name, phase: 'run', attempt: row.attempt + 1, outcome: 'ok' },
    );
    if (won) await options.dispatch(row.id);
  }

  /** The step failed for good: undo the steps before it, from the last. */
  async function unwind(row: RunRow, step: Step<never>, message: string, history?: History): Promise<void> {
    const won = await commit(
      row,
      {
        status: 'compensating',
        step_index: row.stepIndex - 1,
        attempt: 0,
        wake_at: null,
        wait_event: null,
        error: message,
      },
      history,
    );
    if (won) await options.dispatch(row.id);
    options.logger.warn('a workflow step failed for good', { run: row.id, step: step.name, reason: message });
  }

  async function runStep(taken: RunRow, def: WorkflowDef<never>, step: Step<never>): Promise<void> {
    // Another worker that took the step first has it; this one leaves it.
    const row = await claim(taken, step);
    if (row === undefined) return;
    let output: unknown;
    try {
      output = (await within(row, step, (context) => step.run?.(context))) ?? null;
      JSON.stringify(output);
    } catch (error) {
      const message = messageOf(error);
      const attempt = row.attempt + 1;
      const history: History = { step: step.name, phase: 'run', attempt, outcome: 'error', error: message };
      if (attempt >= step.attempts) return unwind(row, step, message, history);
      // The next try is for the sweep, when the backoff has passed, so that no worker waits for it.
      await commit(row, { attempt, wake_at: clock() + step.backoffMs(attempt), error: message }, history);
      return undefined;
    }
    return succeed(row, def, step, output);
  }

  async function enterWait(row: RunRow, step: Step<never>): Promise<void> {
    const wait = step.wait;
    if (wait === undefined) return;
    const wakeAt =
      wait.kind === 'timer' ? clock() + wait.ms : wait.timeoutMs === undefined ? null : clock() + wait.timeoutMs;
    await commit(row, {
      status: 'waiting',
      wake_at: wakeAt,
      wait_event: wait.kind === 'event' ? wait.event : null,
    });
  }

  async function compensateStep(taken: RunRow, def: WorkflowDef<never>): Promise<void> {
    let index = taken.stepIndex;
    while (index >= 0 && def.steps[index]?.compensate === undefined) index -= 1;
    const step = def.steps[index];
    if (index < 0 || step === undefined) {
      await commit(taken, {
        status: taken.cancelled ? 'cancelled' : 'compensated',
        step_index: -1,
        attempt: 0,
        wake_at: null,
        finished_at: clock(),
      });
      return;
    }
    if (taken.wakeAt !== null && taken.wakeAt > due()) return;
    const row = await claim(taken, step);
    if (row === undefined) return;
    const attempt = row.attempt + 1;
    try {
      await within(row, step, (context) => step.compensate?.(context));
    } catch (error) {
      const message = messageOf(error);
      const history: History = { step: step.name, phase: 'compensate', attempt, outcome: 'error', error: message };
      if (attempt >= step.attempts) {
        // A person looks at it: the steps before this one are left as they are, and `retry` goes on from here.
        await commit(
          row,
          { status: 'failed', step_index: index, attempt, wake_at: null, error: message, finished_at: clock() },
          history,
        );
        options.logger.error('a workflow compensation failed for good', {
          run: row.id,
          step: step.name,
          reason: message,
        });
      } else {
        await commit(
          row,
          { step_index: index, attempt, wake_at: clock() + step.backoffMs(attempt), error: message },
          history,
        );
      }
      return;
    }
    const won = await commit(
      row,
      { step_index: index - 1, attempt: 0, wake_at: null },
      { step: step.name, phase: 'compensate', attempt, outcome: 'ok' },
    );
    if (won) await options.dispatch(row.id);
  }

  async function turn(row: RunRow, def: WorkflowDef<never>): Promise<void> {
    if (row.status === 'compensating') return compensateStep(row, def);
    if (row.cancelled) {
      // A cancel only marks the run, so that a step that is running is not cut off: the next turn undoes what is finished.
      const won = await commit(row, {
        status: 'compensating',
        step_index: row.stepIndex - 1,
        attempt: 0,
        wake_at: null,
        wait_event: null,
      });
      if (won) await options.dispatch(row.id);
      return undefined;
    }
    const step = def.steps[row.stepIndex];
    if (step === undefined) {
      await commit(row, { status: 'completed', wake_at: null, finished_at: clock() });
      return undefined;
    }
    const wait = step.wait;
    if (row.status === 'waiting') {
      if (row.wakeAt === null || row.wakeAt > due()) return undefined;
      if (wait?.kind === 'timer') return succeed(row, def, step, null);
      return unwind(
        row,
        step,
        `The wait "${step.name}" got no event ${wait?.kind === 'event' ? wait.event : ''} in time.`,
        { step: step.name, phase: 'run', attempt: 1, outcome: 'error', error: 'timed out' },
      );
    }
    if (wait !== undefined) return enterWait(row, step);
    // A try that failed waits for its backoff.
    if (row.wakeAt !== null && row.wakeAt > due()) return undefined;
    return runStep(row, def, step);
  }

  async function advance(runId: string): Promise<void> {
    const row = await readById(runId);
    if (row === undefined || TERMINAL_STATUSES.includes(row.status)) return;
    const def = registry.get(row.workflow);
    if (def === undefined) {
      await commit(row, {
        status: 'failed',
        error: `The workflow ${row.workflow} is not declared by any module.`,
        finished_at: clock(),
      });
      return;
    }
    await asTenantOf(row, () => turn(row, def));
  }

  const engine: WorkflowEngine = {
    async start(workflow, input) {
      const def = registry.get(workflow.name);
      if (def === undefined) {
        throw workflowError(
          'WORKFLOW_UNKNOWN',
          404,
          `The workflow ${workflow.name} is not declared by any module.`,
          'Add it to workflows of a module.',
        );
      }
      const checked = await checkInput(def.name, def.input, input);
      const id = uuid7();
      const at = clock();
      await (
        await kysely()
      )
        .insertInto(RUNS_TABLE)
        .values({
          id,
          tenant_id: tenantOfCaller(),
          workflow: def.name,
          status: 'running',
          input: JSON.stringify(checked ?? null),
          step_index: 0,
          outputs: '{}',
          attempt: 0,
          cancelled: 0,
          version: 1,
          created_at: at,
          updated_at: at,
        })
        .execute();
      await options.dispatch(id);
      return { runId: id };
    },

    async get(runId): Promise<WorkflowRun> {
      const row = await readOwn(runId);
      const records = await (
        await kysely()
      )
        .selectFrom(STEPS_TABLE)
        .selectAll()
        .where('run_id', '=', row.id)
        .where('tenant_id', '=', row.tenantId)
        .orderBy('seq', 'asc')
        .execute();
      const steps: StepRecord[] = records.map((record) => ({
        step: String(record['step']),
        phase: record['phase'] === 'compensate' ? 'compensate' : 'run',
        attempt: Number(record['attempt']),
        outcome: record['outcome'] === 'error' ? 'error' : 'ok',
        error: textOrNull(record['error']),
        at: Number(record['at']),
      }));
      return { ...summaryOf(row), steps };
    },

    async list(query: RunQuery = {}): Promise<RunPage> {
      const limit = Math.min(Math.max(Math.trunc(query.limit ?? DEFAULT_PAGE), 1), MAX_PAGE);
      let read = (await kysely()).selectFrom(RUNS_TABLE).selectAll().where('tenant_id', '=', tenantOfCaller());
      if (query.status !== undefined) read = read.where('status', '=', query.status);
      if (query.workflow !== undefined) read = read.where('workflow', '=', query.workflow);
      // Ids are UUID v7, so the newest run has the highest id.
      if (query.cursor !== undefined) read = read.where('id', '<', query.cursor);
      const rows = (
        await read
          .orderBy('id', 'desc')
          .limit(limit + 1)
          .execute()
      ).map(rowOf);
      const page = rows.slice(0, limit);
      return { data: page.map(summaryOf), nextCursor: rows.length > limit ? (page.at(-1)?.id ?? null) : null };
    },

    async retry(runId) {
      const row = await readOwn(runId);
      if (row.status !== 'failed') {
        throw workflowError(
          'WORKFLOW_RUN_STATE',
          409,
          `The run ${runId} is ${row.status}, and only a failed run is retried.`,
          'Retry a run that failed.',
        );
      }
      if (await commit(row, { status: 'compensating', attempt: 0, wake_at: null, finished_at: null }))
        await options.dispatch(row.id);
    },

    async cancel(runId) {
      for (let tryNumber = 0; tryNumber < CANCEL_TRIES; tryNumber += 1) {
        const row = await readOwn(runId);
        if (row.status !== 'running' && row.status !== 'waiting') {
          throw workflowError(
            'WORKFLOW_RUN_STATE',
            409,
            `The run ${runId} is ${row.status}, and only a running or waiting run is cancelled.`,
            'Cancel a run that has not ended.',
          );
        }
        const won = await commit(row, { cancelled: 1 });
        if (won) {
          await options.dispatch(row.id);
          return;
        }
      }
      throw workflowError('WORKFLOW_RUN_STATE', 409, `The run ${runId} kept changing.`, 'Try again.');
    },

    async sweep(sweepOptions = {}) {
      const at = sweepOptions.now ?? clock();
      // The sweep is for all tenants, as the scheduler is: it reads only the ids of the runs that are due.
      const rows = await (
        await kysely()
      )
        .selectFrom(RUNS_TABLE)
        .select('id')
        .where((eb) =>
          eb.or([
            eb.and([eb('status', 'in', ['running', 'waiting', 'compensating']), eb('wake_at', '<=', at)]),
            eb.and([
              eb('status', 'in', ['running', 'compensating']),
              eb('wake_at', 'is', null),
              eb('updated_at', '<=', at - STALE_MS),
            ]),
          ]),
        )
        .orderBy('id', 'asc')
        .limit(SWEEP_LIMIT)
        .execute();
      await pretend.run(at, async () => {
        for (const row of rows) await options.dispatch(String(row['id']));
      });
      return rows.length;
    },

    advance,

    async wake(event) {
      if (!awaited.has(event.name)) return 0;
      // A request that names no tenant records none in its event. In a project with one tenant that event is of the default one, as the
      // runs that such a request starts are (CFG-11, ADR 0041).
      const tenant = event.tenantId ?? tenantOfCaller();
      const rows = (
        await (
          await kysely()
        )
          .selectFrom(RUNS_TABLE)
          .selectAll()
          .where('tenant_id', '=', tenant)
          .where('status', '=', 'waiting')
          .where('wait_event', '=', event.name)
          .execute()
      ).map(rowOf);
      let woken = 0;
      for (const row of rows) {
        const def = registry.get(row.workflow);
        const step = def?.steps[row.stepIndex];
        if (def === undefined || step === undefined || step.wait?.kind !== 'event') continue;
        const wait = step.wait;
        let matches = false;
        try {
          matches = await asTenantOf(row, async () => wait.match?.(event.payload, contextOf(row, step)) ?? true);
        } catch (error) {
          options.logger.warn('the match of a workflow wait threw', {
            run: row.id,
            step: step.name,
            reason: messageOf(error),
          });
        }
        if (!matches) continue;
        // The compare-and-set in `succeed` makes a second delivery of the event, or a race with the sweep, change nothing.
        await asTenantOf(row, () => succeed(row, def, step, event.payload));
        woken += 1;
      }
      return woken;
    },
  };
  return engine;
}
