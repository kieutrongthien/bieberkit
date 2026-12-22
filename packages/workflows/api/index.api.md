<!--
  BieberKit

  @file        packages/workflows/api/index.api.md
  @description API report of @bieberkit/workflows: its public surface, checked in CI and reviewed in pull requests.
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

# API report: @bieberkit/workflows

Generated from the built declaration files by `pnpm api:update`. Do not edit by hand. A change here is a change to the public API and needs a changeset (spec section 22.3).

```ts
import { BkError, Logger } from "@bieberkit/core";
import { Database } from "@bieberkit/data/orm";
import { JobDef, Queue, QueueSubscription, Schedule } from "@bieberkit/queue";
import { PluginMigrationStep, SchemaValue } from "@bieberkit/data";
export declare class WorkflowError extends BkError {}
export declare function workflowError(code: string, status: number, message: string, fix: string): WorkflowError;
interface StepContext<Input> {
  readonly input: Input;
  readonly outputs: Readonly<Record<string, unknown>>;
  readonly runId: string;
  readonly idempotencyKey: string;
  readonly tenantId?: string;
  readonly log: Logger;
  readonly signal: AbortSignal;
}
type WaitSpec<Input> = {
  readonly kind: "timer";
  readonly ms: number;
} | {
  readonly kind: "event";
  readonly event: string;
  readonly timeoutMs?: number;
  match?(payload: unknown, context: StepContext<Input>): boolean;
};
interface StepInput<Input> {
  readonly name: string;
  run?(context: StepContext<Input>): unknown;
  compensate?(context: StepContext<Input>): Promise<void> | void;
  readonly attempts?: number;
  readonly backoffMs?: (attempt: number) => number;
  readonly timeoutMs?: number;
  readonly wait?: WaitSpec<Input>;
}
interface Step<Input> {
  readonly name: string;
  run?(context: StepContext<Input>): unknown;
  compensate?(context: StepContext<Input>): Promise<void> | void;
  readonly attempts: number;
  readonly backoffMs: (attempt: number) => number;
  readonly timeoutMs: number;
  readonly wait?: WaitSpec<Input>;
}
interface WorkflowDef<Input = unknown> {
  readonly kind: "workflow";
  readonly name: string;
  readonly input: SchemaValue;
  readonly steps: readonly Step<Input>[];
}
interface WorkflowInput<Schema extends SchemaValue> {
  readonly name: string;
  readonly input: Schema;
  readonly steps: readonly StepInput<InputOf<Schema>>[];
}
type InputOf<Schema> = Schema extends {
  readonly _zod: {
    readonly output: infer Output;
  };
} ? Output : unknown;
type RunStatus = "running" | "waiting" | "compensating" | "completed" | "compensated" | "failed" | "cancelled";
export declare const TERMINAL_STATUSES: readonly RunStatus[];
interface StepRecord {
  readonly step: string;
  readonly phase: "run" | "compensate";
  readonly attempt: number;
  readonly outcome: "ok" | "error";
  readonly error: string | null;
  readonly at: number;
}
interface WorkflowRunSummary {
  readonly id: string;
  readonly workflow: string;
  readonly status: RunStatus;
  readonly input: unknown;
  readonly stepIndex: number;
  readonly outputs: Readonly<Record<string, unknown>>;
  readonly attempt: number;
  readonly wakeAt: number | null;
  readonly waitEvent: string | null;
  readonly error: string | null;
  readonly version: number;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly finishedAt: number | null;
}
interface WorkflowRun extends WorkflowRunSummary {
  readonly steps: readonly StepRecord[];
}
interface RunQuery {
  readonly status?: RunStatus;
  readonly workflow?: string;
  readonly limit?: number;
  readonly cursor?: string;
}
interface RunPage {
  readonly data: readonly WorkflowRunSummary[];
  readonly nextCursor: string | null;
}
interface WorkflowEngine {
  start<Input>(workflow: WorkflowDef<Input>, input: Input): Promise<{
    readonly runId: string;
  }>;
  get(runId: string): Promise<WorkflowRun>;
  list(query?: RunQuery): Promise<RunPage>;
  retry(runId: string): Promise<void>;
  cancel(runId: string): Promise<void>;
  sweep(options?: {
    readonly now?: number;
  }): Promise<number>;
  advance(runId: string): Promise<void>;
  wake(event: {
    readonly name: string;
    readonly tenantId?: string;
    readonly payload: unknown;
  }): Promise<number>;
}
export declare const defaultBackoffMs: (attempt: number) => number;
export declare function defineWorkflow<Schema extends SchemaValue>(workflow: WorkflowInput<Schema>): WorkflowDef<InputOf<Schema>>;
export declare function waitForTimer<Input>(step: {
  readonly name: string;
  readonly ms: number;
}): StepInput<Input>;
export declare function waitForEvent<Input>(step: {
  readonly name: string;
  readonly event: string;
  readonly match?: (payload: unknown, context: StepContext<Input>) => boolean;
  readonly timeoutMs?: number;
}): StepInput<Input>;
export declare function waitForTransition<Input>(step: {
  readonly name: string;
  readonly entity: string;
  readonly transition: string;
  readonly recordId: (context: StepContext<Input>) => string;
  readonly timeoutMs?: number;
}): StepInput<Input>;
interface WorkflowEngineOptions {
  readonly db: Database;
  readonly workflows: readonly WorkflowDef<never>[];
  readonly logger: Logger;
  readonly dispatch: (runId: string) => Promise<void>;
  readonly now?: () => number;
}
export declare function createWorkflowEngine(options: WorkflowEngineOptions): WorkflowEngine;
export declare const ADVANCE_JOB = "workflows.advance";
export declare const WAKE_JOB = "workflows.wake";
export declare const SWEEP_JOB = "workflows.sweep";
interface WorkflowsOptions {
  readonly db: Database;
  readonly workflows: readonly WorkflowDef<never>[];
  readonly logger: Logger;
}
interface Workflows {
  readonly engine: WorkflowEngine;
  readonly jobs: readonly JobDef[];
  readonly subscriptions: readonly QueueSubscription[];
  readonly schedules: readonly Schedule[];
  bind(queue: Queue): void;
}
export declare function createWorkflows(options: WorkflowsOptions): Workflows;
export declare const WORKFLOWS_PLUGIN = "@bieberkit/workflows";
export declare const RUNS_TABLE = "bk_workflow_runs";
export declare const STEPS_TABLE = "bk_workflow_steps";
export declare const workflowsMigrationSteps: readonly PluginMigrationStep[];
declare module "@bieberkit/core" {
  interface ServiceRegistry {
    workflows: WorkflowEngine;
  }
  interface ModuleContributions {
    workflows?: readonly WorkflowDef<never>[];
  }
}
export declare const packageName = "@bieberkit/workflows";
export type { InputOf, RunPage, RunQuery, RunStatus, Step, StepContext, StepInput, StepRecord, WaitSpec, WorkflowDef, WorkflowEngine, WorkflowEngineOptions, WorkflowInput, WorkflowRun, WorkflowRunSummary, Workflows, WorkflowsOptions };
```
