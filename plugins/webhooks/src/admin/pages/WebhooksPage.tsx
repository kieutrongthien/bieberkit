/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/admin/pages/WebhooksPage.tsx
 * @description The screen of the webhooks plugin: its endpoints with their actions, and the log of deliveries.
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
import { DeliveryLog } from '../components/DeliveryLog.tsx';
import { EndpointForm } from '../components/EndpointForm.tsx';
import { SecretDialog } from '../components/SecretDialog.tsx';
import { readEndpoints } from '../lib/read.ts';
import type { EndpointRow } from '../lib/read.ts';

const API = '/api/v1/webhooks/endpoints';
const KEY = ['webhooks'] as const;

export default function WebhooksPage(): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const cache = useQueryClient();
  const canManage = useCan('webhooks.manage');
  const confirm = useConfirm();
  const { message } = App.useApp();
  const [editing, setEditing] = useState<EndpointRow | 'new'>();
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [secret, setSecret] = useState<string>();
  const list = useQuery({
    queryKey: [...KEY, 'endpoints'],
    queryFn: async () => readEndpoints(await client.request('GET', API)),
  });
  const refresh = () => cache.invalidateQueries({ queryKey: KEY });
  const remove = useMutation({
    mutationFn: (id: string) => client.request('DELETE', `${API}/${id}`),
    onSuccess: async () => {
      void message.success(text('webhooks.removed'));
      await refresh();
    },
  });
  const toggle = useMutation({
    mutationFn: (row: EndpointRow) => client.request('PATCH', `${API}/${row.id}`, { body: { enabled: !row.enabled } }),
    onSuccess: refresh,
  });
  const rotate = useMutation({
    mutationFn: async (id: string): Promise<string | undefined> => {
      const answer = await client.request('POST', `${API}/${id}/rotate-secret`, { body: {} });
      const next: unknown = Reflect.get(Object(Reflect.get(Object(answer), 'data')), 'secret');
      return typeof next === 'string' ? next : undefined;
    },
    onSuccess: (next) => setSecret(next),
  });
  const close = () => {
    if (busy || (dirty && !window.confirm(text('webhooks.leave')))) return;
    setEditing(undefined);
    setDirty(false);
  };
  const saved = (made: string | undefined) => {
    setEditing(undefined);
    setDirty(false);
    void message.success(text('webhooks.saved'));
    if (made !== undefined) setSecret(made);
    void refresh();
  };
  const failure = remove.error ?? toggle.error ?? rotate.error;
  return (
    <>
      <PageHeader
        title={text('webhooks.title')}
        description={text('webhooks.help')}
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
                  {text('webhooks.new')}
                </Button>
              ),
            }
          : {})}
      />
      {failure !== null && <Refusal error={failure} />}
      <DataList<EndpointRow>
        label={text('webhooks.title')}
        rows={list.data ?? []}
        rowKey={(row) => row.id}
        rowLabel={(row) => row.name}
        loading={list.isPending}
        {...(list.error ? { error: list.error } : {})}
        onRetry={() => void list.refetch()}
        empty={<EmptyState title={text('webhooks.empty')} text={text('webhooks.emptyHelp')} />}
        columns={[
          {
            key: 'name',
            title: text('webhooks.name'),
            render: (row) =>
              canManage ? (
                <Button type="link" style={{ height: 'auto', padding: 0 }} onClick={() => setEditing(row)}>
                  {row.name}
                </Button>
              ) : (
                row.name
              ),
          },
          { key: 'url', title: text('webhooks.url'), render: (row) => row.url },
          { key: 'events', title: text('webhooks.events'), render: (row) => row.events.join(', ') },
          {
            key: 'enabled',
            title: text('webhooks.enabled'),
            render: (row) => (
              <StatusBadge tone={row.enabled ? 'success' : 'neutral'}>
                {text(row.enabled ? 'webhooks.on' : 'webhooks.off')}
              </StatusBadge>
            ),
          },
        ]}
        {...(canManage
          ? {
              rowActions: (row: EndpointRow) => [
                { key: 'edit', label: text('webhooks.edit'), onSelect: () => setEditing(row) },
                {
                  key: 'toggle',
                  label: text(row.enabled ? 'webhooks.disable' : 'webhooks.enable'),
                  onSelect: () => toggle.mutate(row),
                },
                {
                  key: 'rotate',
                  label: text('webhooks.rotate'),
                  onSelect: () => {
                    void confirm({
                      title: text('webhooks.confirmRotate', { name: row.name }),
                      confirm: text('webhooks.rotate'),
                      danger: true,
                    }).then((yes) => {
                      if (yes) rotate.mutate(row.id);
                      return undefined;
                    });
                  },
                },
                {
                  key: 'delete',
                  label: text('webhooks.remove'),
                  danger: true,
                  onSelect: () => {
                    void confirm({
                      title: text('webhooks.confirmRemove', { name: row.name }),
                      confirm: text('webhooks.remove'),
                      danger: true,
                    }).then((yes) => {
                      if (yes) remove.mutate(row.id);
                      return undefined;
                    });
                  },
                },
              ],
            }
          : {})}
      />
      <DeliveryLog endpoints={list.data ?? []} />
      <Modal
        open={editing !== undefined}
        title={text(editing === 'new' ? 'webhooks.new' : 'webhooks.edit')}
        onCancel={close}
        destroyOnHidden
        footer={null}
        width={720}
        closable={!busy}
        keyboard={!busy}
        mask={{ closable: !busy }}
      >
        {editing !== undefined && (
          <EndpointForm
            key={editing === 'new' ? 'new' : editing.id}
            {...(editing === 'new' ? {} : { initial: editing })}
            onSaved={saved}
            onCancel={close}
            onDirty={setDirty}
            onBusy={setBusy}
          />
        )}
      </Modal>
      <SecretDialog secret={secret} onClose={() => setSecret(undefined)} />
    </>
  );
}
