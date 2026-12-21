/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/admin/pages/CustomFieldsPage.tsx
 * @description The page of the custom fields: choose an entity that opted in, then list, make, change, archive and purge its definitions (CF-07).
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
  useLanguage,
  useMeta,
  useText,
} from '@bieberkit/admin-antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Modal, Select } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { DefinitionForm } from '../components/DefinitionForm.tsx';
import { labelOf, optedIn, readDefinitions } from '../lib/rules.ts';
import type { DefinitionRow } from '../lib/rules.ts';

const API = '/api/v1/custom-fields/definitions';
const KEY = ['custom-fields'] as const;

export default function CustomFieldsPage(): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const cache = useQueryClient();
  const { locale } = useLanguage();
  const canManage = useCan('custom-fields.manage');
  const confirm = useConfirm();
  const { message } = App.useApp();
  const meta = useMeta();
  const entities = optedIn(meta?.entities ?? []);
  const [chosen, setChosen] = useState<string>();
  const entity = chosen ?? entities[0]?.name;
  const [editing, setEditing] = useState<DefinitionRow | 'new'>();
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const list = useQuery({
    queryKey: [...KEY, 'definitions', entity, canManage],
    queryFn: async () =>
      readDefinitions(
        await client.request(
          'GET',
          `${API}?entity=${encodeURIComponent(entity ?? '')}${canManage ? '&includeArchived=true' : ''}`,
        ),
      ),
    enabled: entity !== undefined,
  });
  const refresh = () => cache.invalidateQueries({ queryKey: KEY });
  const archive = useMutation({
    mutationFn: (row: DefinitionRow) =>
      client.request('DELETE', `${API}/${row.id}`, { headers: { 'if-match': `"${String(row.version)}"` } }),
    onSuccess: async () => {
      void message.success(text('custom-fields.archived'));
      await refresh();
    },
  });
  const purge = useMutation({
    mutationFn: (row: DefinitionRow) => client.request('POST', `${API}/${row.id}/purge`, { body: {} }),
    onSuccess: async () => {
      void message.success(text('custom-fields.purging'));
      await refresh();
    },
  });
  const close = () => {
    if (busy || (dirty && !window.confirm(text('custom-fields.leave')))) return;
    setEditing(undefined);
    setDirty(false);
  };
  const failure = archive.error ?? purge.error;
  return (
    <>
      <PageHeader
        title={text('custom-fields.title')}
        description={text('custom-fields.help')}
        {...(canManage && entity !== undefined
          ? {
              actions: (
                <Button
                  type="primary"
                  onClick={() => {
                    setDirty(false);
                    setEditing('new');
                  }}
                >
                  {text('custom-fields.new')}
                </Button>
              ),
            }
          : {})}
      />
      {failure !== null && <Refusal error={failure} />}
      {entity === undefined ? (
        <EmptyState title={text('custom-fields.noEntities')} text={text('custom-fields.noEntitiesHelp')} />
      ) : (
        <>
          <Select
            aria-label={text('custom-fields.entity')}
            style={{ minWidth: 280, marginBottom: 16 }}
            value={entity}
            onChange={setChosen}
            options={entities.map((candidate) => ({
              value: candidate.name,
              label: candidate.label[locale] ?? candidate.label['en'] ?? candidate.name,
            }))}
          />
          <DataList<DefinitionRow>
            label={text('custom-fields.title')}
            rows={list.data ?? []}
            rowKey={(row) => row.id}
            rowLabel={(row) => labelOf(row, locale)}
            loading={list.isPending}
            {...(list.error ? { error: list.error } : {})}
            onRetry={() => void list.refetch()}
            empty={<EmptyState title={text('custom-fields.empty')} text={text('custom-fields.emptyHelp')} />}
            columns={[
              { key: 'label', title: text('custom-fields.name'), render: (row) => labelOf(row, locale) },
              { key: 'key', title: text('custom-fields.key'), render: (row) => row.key },
              {
                key: 'type',
                title: text('custom-fields.type'),
                render: (row) => text(`custom-fields.types.${row.type}`),
              },
              {
                key: 'required',
                title: text('custom-fields.required'),
                render: (row) => (row.required ? text('custom-fields.yes') : text('custom-fields.no')),
              },
              { key: 'position', title: text('custom-fields.position'), render: (row) => String(row.position) },
              {
                key: 'state',
                title: text('custom-fields.state'),
                render: (row) => (
                  <StatusBadge tone={row.archived ? 'neutral' : 'success'}>
                    {text(row.archived ? 'custom-fields.stateArchived' : 'custom-fields.stateActive')}
                  </StatusBadge>
                ),
              },
            ]}
            {...(canManage
              ? {
                  rowActions: (row: DefinitionRow) =>
                    row.archived
                      ? [
                          {
                            key: 'purge',
                            label: text('custom-fields.purge'),
                            danger: true,
                            onSelect: () => {
                              void confirm({
                                title: text('custom-fields.confirmPurge', { name: labelOf(row, locale) }),
                                confirm: text('custom-fields.purge'),
                                danger: true,
                              }).then((yes) => {
                                if (yes) purge.mutate(row);
                                return undefined;
                              });
                            },
                          },
                        ]
                      : [
                          { key: 'edit', label: text('custom-fields.edit'), onSelect: () => setEditing(row) },
                          {
                            key: 'archive',
                            label: text('custom-fields.archive'),
                            danger: true,
                            onSelect: () => {
                              void confirm({
                                title: text('custom-fields.confirmArchive', { name: labelOf(row, locale) }),
                                confirm: text('custom-fields.archive'),
                                danger: true,
                              }).then((yes) => {
                                if (yes) archive.mutate(row);
                                return undefined;
                              });
                            },
                          },
                        ],
                }
              : {})}
          />
        </>
      )}
      <Modal
        open={editing !== undefined}
        title={text(editing === 'new' ? 'custom-fields.new' : 'custom-fields.edit')}
        onCancel={close}
        destroyOnHidden
        footer={null}
        width={640}
        closable={!busy}
        keyboard={!busy}
        mask={{ closable: !busy }}
      >
        {editing !== undefined && entity !== undefined && (
          <DefinitionForm
            key={editing === 'new' ? 'new' : editing.id}
            entity={entity}
            {...(editing === 'new' ? {} : { initial: editing })}
            onSaved={() => {
              setEditing(undefined);
              setDirty(false);
              void message.success(text('custom-fields.saved'));
              void refresh();
            }}
            onCancel={close}
            onDirty={setDirty}
            onBusy={setBusy}
          />
        )}
      </Modal>
    </>
  );
}
