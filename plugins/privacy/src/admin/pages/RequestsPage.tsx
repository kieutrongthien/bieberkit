/**
 * BieberKit
 *
 * @file        plugins/privacy/src/admin/pages/RequestsPage.tsx
 * @description The screen of the privacy requests: who asked what about their data, when it is due, and the moves that finish it (PDP-03).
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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Modal } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { Details } from '../components/Details.tsx';
import { RejectDialog } from '../components/RejectDialog.tsx';
import { RequestForm } from '../components/RequestForm.tsx';
import { actionsOf, isOverdue, readRequests } from '../lib/read.ts';
import type { RequestRow, RequestStatus } from '../lib/read.ts';

const API = '/api/v1/privacy/requests';
const KEY = ['privacy-requests'] as const;

const toneOf = (status: RequestStatus): 'success' | 'warning' | 'neutral' | 'info' => {
  if (status === 'completed') return 'success';
  if (status === 'in_progress') return 'warning';
  return status === 'open' ? 'info' : 'neutral';
};

export default function RequestsPage(): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const cache = useQueryClient();
  const canManage = useCan('privacy.requests.manage');
  const confirm = useConfirm();
  const { message } = App.useApp();
  const [creating, setCreating] = useState(false);
  const [rejecting, setRejecting] = useState<RequestRow>();
  const [shown, setShown] = useState<RequestRow>();
  const list = useQuery({
    queryKey: [...KEY, 'list'],
    queryFn: async () => readRequests(await client.request('GET', API)),
  });
  const refresh = () => cache.invalidateQueries({ queryKey: KEY });
  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'start' | 'complete' }) =>
      client.request('POST', `${API}/${id}/actions/${action}`, { body: {} }),
    onSuccess: async () => {
      void message.success(text('privacy.moved'));
      await refresh();
    },
  });
  const now = Date.now();
  return (
    <>
      <PageHeader
        title={text('privacy.title')}
        description={text('privacy.help')}
        {...(canManage
          ? {
              actions: (
                <Button type="primary" onClick={() => setCreating(true)}>
                  {text('privacy.new')}
                </Button>
              ),
            }
          : {})}
      />
      {act.error !== null && <Refusal error={act.error} />}
      <DataList<RequestRow>
        label={text('privacy.title')}
        rows={list.data ?? []}
        rowKey={(row) => row.id}
        rowLabel={(row) => row.subject}
        loading={list.isPending}
        {...(list.error ? { error: list.error } : {})}
        onRetry={() => void list.refetch()}
        empty={<EmptyState title={text('privacy.empty')} text={text('privacy.emptyHelp')} />}
        columns={[
          {
            key: 'subject',
            title: text('privacy.subject'),
            render: (row) => (
              <Button type="link" style={{ height: 'auto', padding: 0 }} onClick={() => setShown(row)}>
                {row.subject}
              </Button>
            ),
          },
          { key: 'kind', title: text('privacy.kind'), render: (row) => text(`privacy.kind.${row.kind}`) },
          {
            key: 'status',
            title: text('privacy.status'),
            render: (row) => (
              <StatusBadge tone={toneOf(row.status)}>{text(`privacy.status.${row.status}`)}</StatusBadge>
            ),
          },
          {
            key: 'due',
            title: text('privacy.due'),
            render: (row) => (
              <>
                {new Date(row.dueAt).toLocaleDateString()}
                {isOverdue(row, now) && <StatusBadge tone="danger">{text('privacy.overdue')}</StatusBadge>}
              </>
            ),
          },
        ]}
        rowActions={(row: RequestRow) => [
          { key: 'details', label: text('privacy.details'), onSelect: () => setShown(row) },
          ...(canManage
            ? actionsOf(row).map((action) => ({
                key: action,
                label: text(`privacy.${action}`),
                danger: action === 'reject',
                onSelect: () => {
                  if (action === 'reject') {
                    setRejecting(row);
                    return;
                  }
                  void confirm({
                    title: text(
                      action === 'complete' && row.kind === 'deletion'
                        ? 'privacy.confirmDeletion'
                        : `privacy.confirm.${action}`,
                      { name: row.subject },
                    ),
                    confirm: text(`privacy.${action}`),
                    danger: action === 'complete' && row.kind === 'deletion',
                  }).then((yes) => {
                    if (yes) act.mutate({ id: row.id, action });
                    return undefined;
                  });
                },
              }))
            : []),
        ]}
      />
      <Modal
        open={creating}
        title={text('privacy.new')}
        onCancel={() => setCreating(false)}
        destroyOnHidden
        footer={null}
      >
        <RequestForm
          onCancel={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            void message.success(text('privacy.saved'));
            void refresh();
          }}
        />
      </Modal>
      <RejectDialog
        request={rejecting}
        onCancel={() => setRejecting(undefined)}
        onDone={() => {
          setRejecting(undefined);
          void message.success(text('privacy.moved'));
          void refresh();
        }}
      />
      <Details request={shown} onClose={() => setShown(undefined)} />
    </>
  );
}
