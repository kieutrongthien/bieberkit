/**
 * BieberKit
 *
 * @file        plugins/workflows/src/admin/pages/WorkflowsPage.tsx
 * @description The screen of the workflows: the runs with their status, filtered by status, with the history of a run and the retry and cancel actions (WF-06).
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

import {
  DataList,
  EmptyState,
  PageHeader,
  Refusal,
  StatusBadge,
  useAdminClient,
  useCan,
  useConfirm,
  useText,
} from '@bieberkit/admin-antd';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { App, Button, Drawer, Select } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { History } from '../components/History.tsx';
import { isOpen, readRuns } from '../lib/read.ts';
import type { RunRow } from '../lib/read.ts';

const API = '/api/v1/workflows/runs';
const KEY = ['workflows'] as const;
const STATUSES = ['running', 'waiting', 'compensating', 'completed', 'compensated', 'failed', 'cancelled'] as const;
/** How often a screen with runs that have not ended asks again, in milliseconds. */
const REFRESH_MS = 10_000;

const toneOf = (status: string): 'success' | 'warning' | 'danger' | 'neutral' | 'info' => {
  if (status === 'completed') return 'success';
  if (status === 'failed') return 'danger';
  if (status === 'compensated' || status === 'cancelled' || status === 'compensating') return 'warning';
  return status === 'running' ? 'info' : 'neutral';
};

export default function WorkflowsPage(): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const cache = useQueryClient();
  const canManage = useCan('workflows.manage');
  const confirm = useConfirm();
  const { message } = App.useApp();
  const [status, setStatus] = useState<string>();
  const [shown, setShown] = useState<RunRow>();
  const list = useInfiniteQuery({
    queryKey: [...KEY, 'runs', status ?? 'all'],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const query = new URLSearchParams({ pageSize: '50' });
      if (status !== undefined) query.set('status', status);
      if (pageParam !== undefined) query.set('cursor', pageParam);
      return readRuns(await client.request('GET', `${API}?${query.toString()}`));
    },
    getNextPageParam: (last) => last.next,
    refetchInterval: (query) =>
      query.state.data?.pages.some((page) => page.rows.some((row) => isOpen(row.status))) === true ? REFRESH_MS : false,
  });
  const rows = list.data?.pages.flatMap((page) => page.rows) ?? [];
  const refresh = () => cache.invalidateQueries({ queryKey: KEY });
  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'retry' | 'cancel' }) =>
      client.request('POST', `${API}/${id}/${action}`, { body: {} }),
    onSuccess: async (_answer, { action }) => {
      void message.success(text(action === 'retry' ? 'workflows.retried' : 'workflows.cancelled'));
      await refresh();
    },
  });
  const ask = (row: RunRow, action: 'retry' | 'cancel'): void => {
    void confirm({
      title: text(action === 'retry' ? 'workflows.confirmRetry' : 'workflows.confirmCancel', { name: row.workflow }),
      confirm: text(action === 'retry' ? 'workflows.retry' : 'workflows.cancel'),
      danger: action === 'cancel',
    }).then((yes) => {
      if (yes) act.mutate({ id: row.id, action });
      return undefined;
    });
  };
  return (
    <>
      <PageHeader
        title={text('workflows.title')}
        description={text('workflows.help')}
        actions={
          <Select
            style={{ minWidth: 220 }}
            virtual={false}
            allowClear
            value={status}
            placeholder={text('workflows.allStatuses')}
            aria-label={text('workflows.allStatuses')}
            options={STATUSES.map((value) => ({ value, label: text(`workflows.status.${value}`) }))}
            onChange={(value: string | undefined) => setStatus(value)}
          />
        }
      />
      {act.error !== null && <Refusal error={act.error} />}
      <DataList<RunRow>
        label={text('workflows.title')}
        rows={rows}
        rowKey={(row) => row.id}
        rowLabel={(row) => row.workflow}
        loading={list.isPending}
        {...(list.error ? { error: list.error } : {})}
        onRetry={() => void list.refetch()}
        empty={<EmptyState title={text('workflows.empty')} text={text('workflows.emptyHelp')} />}
        columns={[
          {
            key: 'workflow',
            title: text('workflows.workflow'),
            render: (row) => (
              <Button type="link" style={{ height: 'auto', padding: 0 }} onClick={() => setShown(row)}>
                {row.workflow}
              </Button>
            ),
          },
          {
            key: 'status',
            title: text('workflows.statusColumn'),
            render: (row) => (
              <StatusBadge tone={toneOf(row.status)}>{text(`workflows.status.${row.status}`)}</StatusBadge>
            ),
          },
          { key: 'step', title: text('workflows.step'), render: (row) => String(row.stepIndex + 1) },
          { key: 'attempt', title: text('workflows.attempt'), render: (row) => String(row.attempt) },
          {
            key: 'wake',
            title: text('workflows.wakeAt'),
            render: (row) => (row.wakeAt === null ? (row.waitEvent ?? '') : new Date(row.wakeAt).toLocaleString()),
          },
          { key: 'error', title: text('workflows.error'), render: (row) => row.error ?? '' },
          { key: 'time', title: text('workflows.started'), render: (row) => new Date(row.createdAt).toLocaleString() },
        ]}
        rowActions={(row: RunRow) => [
          { key: 'history', label: text('workflows.history'), onSelect: () => setShown(row) },
          ...(canManage && row.status === 'failed'
            ? [{ key: 'retry', label: text('workflows.retry'), onSelect: () => ask(row, 'retry') }]
            : []),
          ...(canManage && (row.status === 'running' || row.status === 'waiting')
            ? [{ key: 'cancel', label: text('workflows.cancel'), danger: true, onSelect: () => ask(row, 'cancel') }]
            : []),
        ]}
      />
      {list.hasNextPage ? (
        <Button style={{ marginTop: 16 }} loading={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
          {text('workflows.loadMore')}
        </Button>
      ) : null}
      <Drawer
        open={shown !== undefined}
        width={720}
        title={shown === undefined ? '' : `${shown.workflow} · ${text(`workflows.status.${shown.status}`)}`}
        onClose={() => setShown(undefined)}
        destroyOnHidden
      >
        {shown === undefined ? null : <History runId={shown.id} />}
      </Drawer>
    </>
  );
}
