/**
 * BieberKit
 *
 * @file        plugins/workflows/src/admin/components/History.tsx
 * @description The history of a run: every try of every step and of every compensation, with its result and its error (WF-06).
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

import { DataList, EmptyState, StatusBadge, useAdminClient, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import type { JSX } from 'react';
import { readSteps } from '../lib/read.ts';
import type { StepRow } from '../lib/read.ts';

const API = '/api/v1/workflows/runs';

/** The tries of one run, in the order that they happened. */
export function History({ runId }: { readonly runId: string }): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const history = useQuery({
    queryKey: ['workflows', 'run', runId],
    queryFn: async () => readSteps(await client.request('GET', `${API}/${runId}`)),
  });
  return (
    <DataList<StepRow>
      label={text('workflows.history')}
      rows={history.data ?? []}
      rowKey={(row) => `${row.phase}:${row.step}:${String(row.attempt)}:${row.at}`}
      rowLabel={(row) => `${row.step} #${String(row.attempt)}`}
      loading={history.isPending}
      {...(history.error ? { error: history.error } : {})}
      onRetry={() => void history.refetch()}
      empty={<EmptyState title={text('workflows.historyEmpty')} text={text('workflows.historyEmptyHelp')} />}
      columns={[
        { key: 'step', title: text('workflows.step'), render: (row) => row.step },
        { key: 'phase', title: text('workflows.phase'), render: (row) => text(`workflows.phase.${row.phase}`) },
        { key: 'attempt', title: text('workflows.attempt'), render: (row) => String(row.attempt) },
        {
          key: 'outcome',
          title: text('workflows.outcome'),
          render: (row) => (
            <StatusBadge tone={row.outcome === 'ok' ? 'success' : 'danger'}>
              {text(`workflows.outcome.${row.outcome}`)}
            </StatusBadge>
          ),
        },
        { key: 'error', title: text('workflows.error'), render: (row) => row.error ?? '' },
        { key: 'time', title: text('workflows.time'), render: (row) => new Date(row.at).toLocaleString() },
      ]}
    />
  );
}
