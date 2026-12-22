/**
 * BieberKit
 *
 * @file        packages/workflows/src/contract.ts
 * @description The contract of the workflows: a definition with steps and waits, a run and its history, and the engine that every caller uses (WF-01 to WF-05).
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

import { BkError } from '@bieberkit/core';
import type { Logger } from '@bieberkit/core';
import type { SchemaValue } from '@bieberkit/data';
import { entityEventName } from '@bieberkit/data/orm';

/** An error of the workflows. Its code starts with `WORKFLOW_`. */
export class WorkflowError extends BkError {}

export function workflowError(code: string, status: number, message: string, fix: string): WorkflowError {
  return new WorkflowError(message, { code, status, fix });
}

/** What a step may see: the input of the run, what the finished steps answered, and who and where it runs. */
export interface StepContext<Input> {
  readonly input: Input;
  /** What each finished step returned, by the name of the step. A wait step gives the payload of its event, or null. */
  readonly outputs: Readonly<Record<string, unknown>>;
  readonly runId: string;
  /** `<runId>:<step>`. The same on every try of the step, so a call to another system can be made once (WF-02). */
  readonly idempotencyKey: string;
  /** The tenant that the run names, as `tenantId` of a route: none in a project with one tenant (CFG-11). */
  readonly tenantId?: string;
  readonly log: Logger;
  /** Aborted when the try takes longer than `timeoutMs` of the step, so that a call that can be cancelled is (WF-03). */
  readonly signal: AbortSignal;
}

/** What a wait step waits for. */
export type WaitSpec<Input> =
  | { readonly kind: 'timer'; readonly ms: number }
  | {
      readonly kind: 'event';
      readonly event: string;
      readonly timeoutMs?: number;
      /** Tells whether an event is the one that this run waits for. Without it every event of the name, in the tenant, is. */
      match?(payload: unknown, context: StepContext<Input>): boolean;
    };

export interface StepInput<Input> {
  /** Unique in the workflow. It names the output and the line of the history. */
  readonly name: string;
  /** Does the work. Delivery is at least once, so it must be safe to run twice (use `idempotencyKey`). */
  run?(context: StepContext<Input>): unknown;
  /** Undoes `run` when a later step fails or the run is cancelled. It must be safe to run twice. */
  compensate?(context: StepContext<Input>): Promise<void> | void;
  /** Tries before the step fails. Defaults to 3. */
  readonly attempts?: number;
  /** Milliseconds to wait after the nth failed try. Defaults to 1 s doubled each time, at most an hour. */
  readonly backoffMs?: (attempt: number) => number;
  /**
   * Milliseconds that one try of `run` or `compensate` may take, from 1 to an hour. A try that takes longer fails as a try, and
   * `context.signal` is aborted. Defaults to 5 minutes. While a try runs no other worker runs the step (WF-03).
   */
  readonly timeoutMs?: number;
  /** Set by `waitForTimer`, `waitForEvent` and `waitForTransition`. A step has `run` or `wait`. */
  readonly wait?: WaitSpec<Input>;
}

/** A step as the engine reads it: every default is filled in. */
export interface Step<Input> {
  readonly name: string;
  run?(context: StepContext<Input>): unknown;
  compensate?(context: StepContext<Input>): Promise<void> | void;
  readonly attempts: number;
  readonly backoffMs: (attempt: number) => number;
  readonly timeoutMs: number;
  readonly wait?: WaitSpec<Input>;
}

/** The descriptor of a workflow. It holds no connection, so a module can declare it anywhere. */
export interface WorkflowDef<Input = unknown> {
  readonly kind: 'workflow';
  /** `<module>.<workflow>`, lower case. */
  readonly name: string;
  readonly input: SchemaValue;
  readonly steps: readonly Step<Input>[];
}

export interface WorkflowInput<Schema extends SchemaValue> {
  readonly name: string;
  /** The schema of the input (Zod). It is checked when a run starts. */
  readonly input: Schema;
  readonly steps: readonly StepInput<InputOf<Schema>>[];
}

/** The type that a Zod schema makes. */
export type InputOf<Schema> = Schema extends { readonly _zod: { readonly output: infer Output } } ? Output : unknown;

export type RunStatus = 'running' | 'waiting' | 'compensating' | 'completed' | 'compensated' | 'failed' | 'cancelled';

export const TERMINAL_STATUSES: readonly RunStatus[] = ['completed', 'compensated', 'failed', 'cancelled'];

export interface StepRecord {
  readonly step: string;
  readonly phase: 'run' | 'compensate';
  /** The try, from 1. */
  readonly attempt: number;
  readonly outcome: 'ok' | 'error';
  readonly error: string | null;
  /** Epoch milliseconds. */
  readonly at: number;
}

export interface WorkflowRunSummary {
  readonly id: string;
  readonly workflow: string;
  readonly status: RunStatus;
  readonly input: unknown;
  /** The step to run next; while compensating, the step to undo next. */
  readonly stepIndex: number;
  readonly outputs: Readonly<Record<string, unknown>>;
  /** The failed tries of the step that it is at. */
  readonly attempt: number;
  /** When the run is due again, in epoch milliseconds: the end of a backoff or of a timer. */
  readonly wakeAt: number | null;
  readonly waitEvent: string | null;
  readonly error: string | null;
  readonly version: number;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly finishedAt: number | null;
}

export interface WorkflowRun extends WorkflowRunSummary {
  /** Every try of every step, in order. */
  readonly steps: readonly StepRecord[];
}

export interface RunQuery {
  readonly status?: RunStatus;
  readonly workflow?: string;
  /** 1 to 100. Defaults to 20. */
  readonly limit?: number;
  readonly cursor?: string;
}

export interface RunPage {
  readonly data: readonly WorkflowRunSummary[];
  readonly nextCursor: string | null;
}

/** The workflows of the project, as `services.workflows`. The calls that name a run read the runs of the tenant of the caller. */
export interface WorkflowEngine {
  /** Checks the input and stores a run, which the jobs then carry out. `WORKFLOW_UNKNOWN`, `WORKFLOW_INPUT_INVALID`. */
  start<Input>(workflow: WorkflowDef<Input>, input: Input): Promise<{ readonly runId: string }>;
  get(runId: string): Promise<WorkflowRun>;
  list(query?: RunQuery): Promise<RunPage>;
  /** Puts a failed run back at the compensation that failed. `WORKFLOW_RUN_STATE` for a run that did not fail. */
  retry(runId: string): Promise<void>;
  /** Undoes the finished steps and ends the run as cancelled. `WORKFLOW_RUN_STATE` for a run that is not running or waiting. */
  cancel(runId: string): Promise<void>;
  /**
   * Hands the runs that are due to the jobs: a backoff or a timer that ended, and a run that no job has touched for a while. `now`
   * is for tests: the work that the call starts counts the time as `now`. Answers the number of runs.
   */
  sweep(options?: { readonly now?: number }): Promise<number>;
  /** Carries out one turn of a run: one step, one compensation, or the start of a wait. The job `workflows.advance` calls it. */
  advance(runId: string): Promise<void>;
  /** Wakes the runs of `tenantId` that wait for the event `event`. Answers the number that went on. */
  wake(event: { readonly name: string; readonly tenantId?: string; readonly payload: unknown }): Promise<number>;
}

const NAME = /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/;
const STEP_NAME = /^[A-Za-z][A-Za-z0-9_-]{0,99}$/;
const MAX_ATTEMPTS = 20;
/** The time that one try of a step may take, when the step does not say. */
export const DEFAULT_STEP_TIMEOUT_MS = 300_000;
const MAX_STEP_TIMEOUT_MS = 3_600_000;
const MAX_BACKOFF_MS = 3_600_000;

/** 1 s, 2 s, 4 s and on, at most an hour. */
export const defaultBackoffMs = (attempt: number): number =>
  Math.min(1000 * 2 ** Math.max(attempt - 1, 0), MAX_BACKOFF_MS);

function invalid(message: string, fix: string): never {
  throw workflowError('WORKFLOW_DEFINITION_INVALID', 500, message, fix);
}

function normalize<Input>(workflow: string, step: StepInput<Input>): Step<Input> {
  if (!STEP_NAME.test(step.name)) {
    invalid(
      `${workflow}: "${step.name}" is not a step name.`,
      'Start with a letter and use letters, digits, dashes and underscores, up to 100.',
    );
  }
  const attempts = step.attempts ?? (step.wait === undefined ? 3 : 1);
  if (!Number.isInteger(attempts) || attempts < 1 || attempts > MAX_ATTEMPTS) {
    invalid(`${workflow}.${step.name}: attempts must be a whole number from 1 to ${MAX_ATTEMPTS}.`, 'Use 3.');
  }
  const timeoutMs = step.timeoutMs ?? DEFAULT_STEP_TIMEOUT_MS;
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > MAX_STEP_TIMEOUT_MS) {
    invalid(
      `${workflow}.${step.name}: timeoutMs must be a whole number of milliseconds from 1 to ${MAX_STEP_TIMEOUT_MS}.`,
      'Give the time that one try may take, or leave it out for 5 minutes.',
    );
  }
  if ((step.run === undefined) === (step.wait === undefined)) {
    invalid(
      `${workflow}.${step.name} must have a run, or be a wait.`,
      'Give it run, or make it with waitForTimer, waitForEvent or waitForTransition.',
    );
  }
  return {
    name: step.name,
    ...(step.run === undefined ? {} : { run: (context) => step.run?.(context) }),
    ...(step.compensate === undefined ? {} : { compensate: (context) => step.compensate?.(context) }),
    attempts,
    backoffMs: step.backoffMs ?? defaultBackoffMs,
    timeoutMs,
    ...(step.wait === undefined ? {} : { wait: step.wait }),
  };
}

/** Declares a workflow. It checks the declaration and returns a plain descriptor. */
export function defineWorkflow<Schema extends SchemaValue>(
  workflow: WorkflowInput<Schema>,
): WorkflowDef<InputOf<Schema>> {
  if (!NAME.test(workflow.name)) {
    invalid(
      `"${workflow.name}" is not a workflow name.`,
      'Name it like shop.fulfil: lower case, a module and a workflow.',
    );
  }
  if (workflow.steps.length === 0) invalid(`${workflow.name} has no step.`, 'Give it one step or more.');
  const steps = workflow.steps.map((step) => normalize(workflow.name, step));
  const seen = new Set<string>();
  for (const step of steps) {
    if (seen.has(step.name)) invalid(`${workflow.name} has two steps named ${step.name}.`, 'Name each step once.');
    seen.add(step.name);
  }
  return { kind: 'workflow', name: workflow.name, input: workflow.input, steps };
}

/** A step that lets `ms` milliseconds pass. The run is stored and no worker is held (WF-04). */
export function waitForTimer<Input>(step: { readonly name: string; readonly ms: number }): StepInput<Input> {
  if (!Number.isFinite(step.ms) || step.ms < 1)
    invalid(`${step.name}: ms must be a positive number.`, 'Give the wait in milliseconds.');
  return { name: step.name, wait: { kind: 'timer', ms: step.ms } };
}

/** A step that waits for an outbox event of the tenant of the run. Its payload is the output of the step (WF-04). */
export function waitForEvent<Input>(step: {
  readonly name: string;
  readonly event: string;
  readonly match?: (payload: unknown, context: StepContext<Input>) => boolean;
  /** After this long without the event the step fails, and the run is undone. Without it the step waits for ever. */
  readonly timeoutMs?: number;
}): StepInput<Input> {
  if (step.event === '' || step.event.length > 200) {
    invalid(`${step.name}: the event has 1 to 200 characters.`, 'Name it like shop.payment.received.');
  }
  if (step.timeoutMs !== undefined && (!Number.isFinite(step.timeoutMs) || step.timeoutMs < 1)) {
    invalid(`${step.name}: timeoutMs must be a positive number.`, 'Give the time in milliseconds, or leave it out.');
  }
  return {
    name: step.name,
    wait: {
      kind: 'event',
      event: step.event,
      ...(step.timeoutMs === undefined ? {} : { timeoutMs: step.timeoutMs }),
      ...(step.match === undefined ? {} : { match: (payload, context) => step.match?.(payload, context) === true }),
    },
  };
}

/** A step that waits for a transition of the record `recordId` of an entity, so that who may approve is the rule of the entity (WF-05). */
export function waitForTransition<Input>(step: {
  readonly name: string;
  readonly entity: string;
  readonly transition: string;
  readonly recordId: (context: StepContext<Input>) => string;
  readonly timeoutMs?: number;
}): StepInput<Input> {
  return waitForEvent<Input>({
    name: step.name,
    event: entityEventName(step.entity, step.transition),
    match: (payload, context) =>
      typeof payload === 'object' && payload !== null && Reflect.get(payload, 'id') === step.recordId(context),
    ...(step.timeoutMs === undefined ? {} : { timeoutMs: step.timeoutMs }),
  });
}
