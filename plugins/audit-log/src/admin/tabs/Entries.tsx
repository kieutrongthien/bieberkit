/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/tabs/Entries.tsx
 * @description The entries of the log, filtered, opened one at a time, and exported (UI-32, AUD-01 to AUD-04).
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
  Pager,
  Refusal,
  useAdminNavigate,
  useAdminSearch,
  useCan,
  useCursorList,
  useText,
} from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Flex, Form, Input, Select } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { EntryDetail } from '../components/EntryDetail.tsx';
import { ENTRIES, exportAddress, filterQuery, readEntry } from '../lib/log.ts';
import type { Filters, LogEntry } from '../lib/log.ts';
import { useLogApi, useTime } from '../lib/useLog.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function Entries(): JSX.Element {
  const t = useText();
  const api = useLogApi();
  const time = useTime();
  const navigate = useAdminNavigate();
  const exports = useCan('audit-log.export');
  const { entry } = useAdminSearch();
  const [query, setQuery] = useState<Record<string, string>>({});
  const [form] = Form.useForm<Filters>();
  const actions = useQuery({ queryKey: ['audit-log', 'actions'], queryFn: () => api.actions() });
  const list = useCursorList<LogEntry>({ path: ENTRIES, query: { pageSize: 20, ...query }, read: readEntry });
  const open = (id: string | undefined): void =>
    navigate('/audit-log', { search: id === undefined ? {} : { entry: id }, replace: true });
  const id = { pattern: UUID, message: t('audit-log.filter.id') };
  return (
    <>
      <Form<Filters>
        form={form}
        name="bk-audit-filters"
        layout="vertical"
        onFinish={(values) => setQuery(filterQuery(values))}
        style={{ marginBottom: 12 }}
      >
        <Flex gap="small" wrap align="flex-end">
          <Form.Item label={t('audit-log.column.action')} name="action" style={{ width: 240, marginBottom: 0 }}>
            <Select
              allowClear
              showSearch
              options={(actions.data ?? []).map((action) => ({ value: action, label: action }))}
            />
          </Form.Item>
          <Form.Item label={t('audit-log.column.entity')} name="entity" style={{ marginBottom: 0 }}>
            <Input />
          </Form.Item>
          <Form.Item label={t('audit-log.recordId')} name="recordId" rules={[id]} style={{ marginBottom: 0 }}>
            <Input />
          </Form.Item>
          <Form.Item label={t('audit-log.actorId')} name="actorId" rules={[id]} style={{ marginBottom: 0 }}>
            <Input />
          </Form.Item>
          <Form.Item label={t('audit-log.filter.from')} name="from" style={{ marginBottom: 0 }}>
            <Input type="datetime-local" />
          </Form.Item>
          <Form.Item label={t('audit-log.filter.to')} name="to" style={{ marginBottom: 0 }}>
            <Input type="datetime-local" />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            {t('audit-log.filter.apply')}
          </Button>
          <Button
            onClick={() => {
              form.resetFields();
              setQuery({});
            }}
          >
            {t('audit-log.filter.clear')}
          </Button>
        </Flex>
      </Form>
      {exports ? (
        <div className="bk-page-actions">
          <Button href={exportAddress('csv', query)} download>
            {t('audit-log.export.csv')}
          </Button>
          <Button href={exportAddress('ndjson', query)} download>
            {t('audit-log.export.ndjson')}
          </Button>
        </div>
      ) : null}
      {list.error === undefined ? null : <Refusal error={list.error} title={t('audit-log.loadError')} />}
      <DataList<LogEntry>
        label={t('audit-log.tab.entries')}
        rows={list.rows}
        rowKey={(row) => row.id}
        loading={list.loading}
        empty={t('audit-log.noEntries')}
        columns={[
          {
            key: 'action',
            title: t('audit-log.column.action'),
            render: (row) => (
              <Button
                type="link"
                style={{ padding: 0, height: 'auto', whiteSpace: 'normal' }}
                onClick={() => open(row.id)}
              >
                {row.action}
              </Button>
            ),
          },
          { key: 'at', title: t('audit-log.column.at'), render: (row) => time(row.at) },
          { key: 'who', title: t('audit-log.column.who'), render: (row) => row.who || t('audit-log.system') },
          { key: 'entity', title: t('audit-log.column.entity'), render: (row) => row.entity },
        ]}
      />
      <Pager list={list} />
      {entry === undefined ? null : <EntryDetail key={entry} id={entry} onClose={() => open(undefined)} />}
    </>
  );
}
