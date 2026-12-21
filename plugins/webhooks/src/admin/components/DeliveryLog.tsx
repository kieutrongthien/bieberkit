/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/admin/components/DeliveryLog.tsx
 * @description The log of the attempts to deliver events, newest first, of one endpoint or all of them (WH-01).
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

import { DataList, EmptyState, PageHeader, StatusBadge, useAdminClient, useText } from '@bieberkit/admin-antd';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Button, Select } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { readDeliveries } from '../lib/read.ts';
import type { DeliveryRow, EndpointRow } from '../lib/read.ts';

const API = '/api/v1/webhooks/deliveries';

const toneOf = (status: string): 'success' | 'warning' | 'danger' | 'neutral' =>
  status === 'success' ? 'success' : status === 'failed' ? 'warning' : status === 'dead' ? 'danger' : 'neutral';

/** The attempts to deliver, newest first, of one endpoint or of all of them. */
export function DeliveryLog({ endpoints }: { readonly endpoints: readonly EndpointRow[] }): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const [endpointId, setEndpointId] = useState<string>();
  const log = useInfiniteQuery({
    queryKey: ['webhooks', 'deliveries', endpointId ?? 'all'],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const query = new URLSearchParams({ pageSize: '50' });
      if (endpointId !== undefined) query.set('endpointId', endpointId);
      if (pageParam !== undefined) query.set('cursor', pageParam);
      return readDeliveries(await client.request('GET', `${API}?${query.toString()}`));
    },
    getNextPageParam: (last) => last.next,
  });
  const rows = log.data?.pages.flatMap((page) => page.rows) ?? [];
  const nameOf = (id: string): string => endpoints.find((endpoint) => endpoint.id === id)?.name ?? id;
  return (
    <section>
      <PageHeader
        title={text('webhooks.logTitle')}
        description={text('webhooks.logHelp')}
        actions={
          <Select
            style={{ minWidth: 220 }}
            virtual={false}
            allowClear
            value={endpointId}
            placeholder={text('webhooks.allEndpoints')}
            aria-label={text('webhooks.allEndpoints')}
            options={endpoints.map((endpoint) => ({ value: endpoint.id, label: endpoint.name }))}
            onChange={(value: string | undefined) => setEndpointId(value)}
          />
        }
      />
      <DataList<DeliveryRow>
        label={text('webhooks.logTitle')}
        rows={rows}
        rowKey={(row) => row.id}
        rowLabel={(row) => `${row.event} #${String(row.attempt)}`}
        loading={log.isPending}
        {...(log.error ? { error: log.error } : {})}
        onRetry={() => void log.refetch()}
        empty={<EmptyState title={text('webhooks.logEmpty')} text={text('webhooks.logEmptyHelp')} />}
        columns={[
          { key: 'event', title: text('webhooks.event'), render: (row) => row.event },
          { key: 'endpoint', title: text('webhooks.endpoint'), render: (row) => nameOf(row.endpointId) },
          { key: 'attempt', title: text('webhooks.attempt'), render: (row) => String(row.attempt) },
          {
            key: 'status',
            title: text('webhooks.status'),
            render: (row) => (
              <StatusBadge tone={toneOf(row.status)}>{text(`webhooks.status.${row.status}`)}</StatusBadge>
            ),
          },
          {
            key: 'code',
            title: text('webhooks.code'),
            render: (row) => (row.statusCode === null ? '' : String(row.statusCode)),
          },
          { key: 'duration', title: text('webhooks.duration'), render: (row) => `${String(row.durationMs)} ms` },
          { key: 'error', title: text('webhooks.error'), render: (row) => row.error ?? '' },
          { key: 'time', title: text('webhooks.time'), render: (row) => new Date(row.createdAt).toLocaleString() },
        ]}
      />
      {log.hasNextPage ? (
        <Button style={{ marginTop: 16 }} loading={log.isFetchingNextPage} onClick={() => void log.fetchNextPage()}>
          {text('webhooks.loadMore')}
        </Button>
      ) : null}
    </section>
  );
}
