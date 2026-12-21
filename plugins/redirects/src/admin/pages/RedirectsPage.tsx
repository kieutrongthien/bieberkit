/**
 * BieberKit
 *
 * @file        plugins/redirects/src/admin/pages/RedirectsPage.tsx
 * @description Lists and edits the public site redirect rules.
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
import { App, Button, Modal, Pagination } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { RedirectForm } from '../components/RedirectForm.tsx';
const API = '/api/v1/redirects/rules';
const KEY = ['site-redirects'] as const;
interface Draft {
  readonly status: number;
  readonly source: string;
  readonly target?: string;
}

function readList(input: unknown): { data: Draft[]; total: number } {
  if (typeof input !== 'object' || input === null || !('data' in input) || !Array.isArray(input.data)) {
    return { data: [], total: 0 };
  }
  const data = input.data.flatMap((candidate: unknown) => {
    if (
      typeof candidate !== 'object' ||
      candidate === null ||
      !('source' in candidate) ||
      typeof candidate.source !== 'string' ||
      !('status' in candidate) ||
      typeof candidate.status !== 'number'
    )
      return [];
    const { source, status } = candidate;
    const target = 'target' in candidate && typeof candidate.target === 'string' ? candidate.target : undefined;
    return [target === undefined ? { source, status } : { source, status, target }];
  });
  return { data, total: 'total' in input && typeof input.total === 'number' ? input.total : data.length };
}

export default function RedirectsPage(): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const cache = useQueryClient();
  const canManage = useCan('redirects.manage');
  const confirm = useConfirm();
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Draft | 'new'>();
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const list = useQuery({
    queryKey: [...KEY, page],
    queryFn: async () => readList(await client.request('GET', API + '?page=' + String(page))),
  });
  const remove = useMutation({
    mutationFn: (source: string) => client.request('DELETE', API + '?' + new URLSearchParams({ source })),
    onSuccess: async () => {
      void message.success(text('redirects.removed'));
      if ((list.data?.data.length ?? 0) === 1 && page > 1) setPage(page - 1);
      await cache.invalidateQueries({ queryKey: KEY });
    },
  });
  const close = () => {
    if (busy || (dirty && !window.confirm(text('redirects.leave')))) return;
    setEditing(undefined);
    setDirty(false);
  };
  const saved = () => {
    setEditing(undefined);
    setDirty(false);
    void message.success(text('redirects.saved'));
    void cache.invalidateQueries({ queryKey: KEY });
  };
  return (
    <>
      <PageHeader
        title={text('redirects.title')}
        description={text('redirects.help')}
        {...(canManage
          ? {
              actions: (
                <Button
                  type="primary"
                  onClick={() => {
                    setDirty(false);
                    setEditing('new');
                  }}
                >
                  {text('redirects.new')}
                </Button>
              ),
            }
          : {})}
      />
      {remove.isError && <Refusal error={remove.error} />}
      <DataList<Draft>
        label={text('redirects.title')}
        rows={list.data?.data ?? []}
        rowKey={(row) => row.source}
        rowLabel={(row) => row.source}
        loading={list.isPending}
        {...(list.error ? { error: list.error } : {})}
        onRetry={() => void list.refetch()}
        empty={<EmptyState title={text('redirects.empty')} text={text('redirects.emptyHelp')} />}
        columns={[
          {
            key: 'source',
            title: text('redirects.source'),
            render: (row) =>
              canManage ? (
                <Button
                  type="link"
                  style={{ height: 'auto', whiteSpace: 'normal', textAlign: 'start', overflowWrap: 'anywhere' }}
                  onClick={() => setEditing(row)}
                >
                  {row.source}
                </Button>
              ) : (
                row.source
              ),
          },
          { key: 'target', title: text('redirects.target'), render: (row) => row.target ?? '' },
          {
            key: 'status',
            title: text('redirects.status'),
            render: (row) => (
              <StatusBadge tone={row.status === 410 ? 'warning' : 'info'}>
                {text('redirects.' + String(row.status))}
              </StatusBadge>
            ),
          },
        ]}
        {...(canManage
          ? {
              rowActions: (row: Draft) => [
                { key: 'edit', label: text('redirects.edit'), onSelect: () => setEditing(row) },
                {
                  key: 'delete',
                  label: text('redirects.remove'),
                  danger: true,
                  onSelect: () => {
                    if (remove.isPending) return;
                    void confirm({
                      title: text('redirects.confirmNamed', { source: row.source }),
                      confirm: text('redirects.remove'),
                      danger: true,
                    }).then((yes) => {
                      if (yes) remove.mutate(row.source);
                      return undefined;
                    });
                  },
                },
              ],
            }
          : {})}
      />
      <Pagination
        style={{ marginTop: 16 }}
        current={page}
        pageSize={50}
        total={list.data?.total ?? 0}
        showSizeChanger={false}
        hideOnSinglePage
        onChange={setPage}
      />
      <Modal
        open={editing !== undefined}
        title={text(editing === 'new' ? 'redirects.new' : 'redirects.edit')}
        onCancel={close}
        destroyOnHidden
        footer={null}
        width={720}
        closable={!busy}
        keyboard={!busy}
        mask={{ closable: !busy }}
      >
        {editing !== undefined && (
          <RedirectForm
            key={editing === 'new' ? 'new' : editing.source}
            {...(editing === 'new' ? {} : { initial: editing })}
            onSaved={saved}
            onCancel={close}
            onDirty={setDirty}
            onBusy={setBusy}
          />
        )}
      </Modal>
    </>
  );
}
