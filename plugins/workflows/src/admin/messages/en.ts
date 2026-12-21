/**
 * BieberKit
 *
 * @file        plugins/workflows/src/admin/messages/en.ts
 * @description The English texts of the workflows screen.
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

import type { Texts } from '@bieberkit/admin-core';

export const en: Texts = {
  'workflows.title': 'Workflows',
  'workflows.help':
    'Multi-step operations that run in the background. See where each one is, why one failed, and retry or cancel it.',
  'workflows.allStatuses': 'All statuses',
  'workflows.empty': 'No workflows have run',
  'workflows.emptyHelp': 'A run appears here when a module starts a workflow.',
  'workflows.loadMore': 'Load more',
  'workflows.workflow': 'Workflow',
  'workflows.statusColumn': 'Status',
  'workflows.status.running': 'Running',
  'workflows.status.waiting': 'Waiting',
  'workflows.status.compensating': 'Undoing',
  'workflows.status.completed': 'Completed',
  'workflows.status.compensated': 'Undone',
  'workflows.status.failed': 'Needs attention',
  'workflows.status.cancelled': 'Cancelled',
  'workflows.step': 'Step',
  'workflows.attempt': 'Try',
  'workflows.wakeAt': 'Next',
  'workflows.error': 'Error',
  'workflows.started': 'Started',
  'workflows.history': 'History',
  'workflows.historyEmpty': 'Nothing has run yet',
  'workflows.historyEmptyHelp': 'The tries of each step appear here as they happen.',
  'workflows.phase': 'Phase',
  'workflows.phase.run': 'Step',
  'workflows.phase.compensate': 'Undo',
  'workflows.outcome': 'Result',
  'workflows.outcome.ok': 'Done',
  'workflows.outcome.error': 'Failed',
  'workflows.time': 'When',
  'workflows.retry': 'Retry',
  'workflows.cancel': 'Cancel run',
  'workflows.retried': 'The run goes on',
  'workflows.cancelled': 'The run is being cancelled',
  'workflows.confirmRetry': 'Retry {name}? It goes on from the undo that failed.',
  'workflows.confirmCancel': 'Cancel {name}? The steps that are done are undone, in reverse order.',
  'workflows.codes.module.workflows': 'Workflows',
  'workflows.codes.permission.workflows.manage': 'Retry and cancel workflow runs',
  'workflows.codes.permission.workflows.read': 'Read workflow runs and their history',
};
