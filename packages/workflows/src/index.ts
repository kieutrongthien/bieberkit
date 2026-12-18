/**
 * BieberKit
 *
 * @file        packages/workflows/src/index.ts
 * @description Public API of @bieberkit/workflows: defining a workflow, its waits, the engine, its jobs and its tables (WF-01 to WF-05).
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

import type { WorkflowDef, WorkflowEngine } from './contract.ts';

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    /** The workflows of the project: start a run, read it, retry or cancel it (WF-01 to WF-05). */
    workflows: WorkflowEngine;
  }
  interface ModuleContributions {
    /** The workflows of the module (WF-01). The server registers them with those of the other modules. */
    workflows?: readonly WorkflowDef<never>[];
  }
}

export {
  defaultBackoffMs,
  defineWorkflow,
  TERMINAL_STATUSES,
  waitForEvent,
  waitForTimer,
  waitForTransition,
  WorkflowError,
  workflowError,
} from './contract.ts';
export type {
  InputOf,
  RunPage,
  RunQuery,
  RunStatus,
  Step,
  StepContext,
  StepInput,
  StepRecord,
  WaitSpec,
  WorkflowDef,
  WorkflowEngine,
  WorkflowInput,
  WorkflowRun,
  WorkflowRunSummary,
} from './contract.ts';
export { createWorkflowEngine } from './engine.ts';
export type { WorkflowEngineOptions } from './engine.ts';
export { ADVANCE_JOB, createWorkflows, SWEEP_JOB, WAKE_JOB } from './runtime.ts';
export type { Workflows, WorkflowsOptions } from './runtime.ts';
export { RUNS_TABLE, STEPS_TABLE, WORKFLOWS_PLUGIN, workflowsMigrationSteps } from './tables.ts';

/** npm name of this package. */
export const packageName = '@bieberkit/workflows';
