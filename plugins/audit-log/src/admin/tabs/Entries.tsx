/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/tabs/Entries.tsx
 * @description The entries of the audit log: asked about by person, action, kind of record and period, read as sentences by day, and exported (UI-32, AUD-01 to AUD-04).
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
  EmptyState,
  FilterBar,
  Pager,
  Refusal,
  useAdminNavigate,
  useAdminSearch,
  useCan,
  useCursorList,
  useText,
} from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Dropdown, Flex, Form, Input, Skeleton } from 'antd';
import { useMemo, useState } from 'react';
import type { JSX } from 'react';
import { EntryDetail } from '../components/EntryDetail.tsx';
import { EntryList } from '../components/EntryList.tsx';
import { PersonFilter } from '../components/PersonFilter.tsx';
import { ENTRIES, exportAddress, filterQuery, readEntry } from '../lib/log.ts';
import type { Filters, LogEntry } from '../lib/log.ts';
import { PERIODS, periodOf } from '../lib/sentence.ts';
import type { Period } from '../lib/sentence.ts';
import { useKinds } from '../lib/useKinds.ts';
import { useLogApi } from '../lib/useLog.ts';
import { useWords } from '../lib/useSentence.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function save(address: string): void {
  const link = document.createElement('a');
  link.href = address;
  link.download = '';
  link.click();
}

export function Entries(): JSX.Element {
  const t = useText();
  const api = useLogApi();
  const words = useWords();
  const kinds = useKinds();
  const navigate = useAdminNavigate();
  const exports = useCan('audit-log.export');
  // Without this permission the names of people are not open, so an actor is asked for by id, as before.
  const readsPeople = useCan('users.read');
  const { entry } = useAdminSearch();
  const [action, setAction] = useState<string>();
  const [entity, setEntity] = useState<string>();
  const [person, setPerson] = useState<string>();
  const [period, setPeriod] = useState<Period>();
  const [times, setTimes] = useState<Filters>({});
  const [more, setMore] = useState<Filters>({});
  const [form] = Form.useForm<Filters>();
  const actions = useQuery({ queryKey: ['audit-log', 'actions'], queryFn: () => api.actions() });
  // The instant that "the last 7 days" begins at is taken when the choice is made, so that the list is not asked for again and again.
  const since = useMemo(() => periodOf(period, new Date()), [period]);
  const query = {
    ...filterQuery({
      ...(action === undefined ? {} : { action }),
      ...(entity === undefined ? {} : { entity }),
      ...(person === undefined ? {} : { actorId: person }),
      ...(period === 'custom' ? times : {}),
      ...more,
    }),
    ...since,
  };
  const list = useCursorList<LogEntry>({ path: ENTRIES, query: { pageSize: 20, ...query }, read: readEntry });
  const open = (id: string | undefined): void =>
    navigate('/audit-log', { search: id === undefined ? {} : { entry: id }, replace: true });
  const filtered = Object.keys(query).length > 0;
  const clear = (): void => {
    setAction(undefined);
    setEntity(undefined);
    setPerson(undefined);
    setPeriod(undefined);
    setTimes({});
    setMore({});
    form.resetFields();
  };
  const id = { pattern: UUID, message: t('audit-log.filter.id') };
  const time = (key: 'from' | 'to'): JSX.Element => (
    <label className="bk-filter-time">
      <span>{t(`audit-log.filter.${key}`)}</span>
      <Input
        type="datetime-local"
        value={times[key] ?? ''}
        onChange={(event) => setTimes((held) => ({ ...held, [key]: event.target.value }))}
      />
    </label>
  );
  return (
    <>
      <FilterBar
        filters={[
          {
            key: 'action',
            label: t('audit-log.filter.action'),
            value: action,
            searchable: true,
            options: (actions.data ?? []).map((code) => ({ value: code, label: words.action(code) })),
            onChange: setAction,
          },
          {
            key: 'entity',
            label: t('audit-log.column.entity'),
            value: entity,
            searchable: true,
            options: kinds,
            onChange: setEntity,
          },
          {
            key: 'period',
            label: t('audit-log.filter.period'),
            value: period,
            options: PERIODS.map((value) => ({ value, label: t(`audit-log.period.${value}`) })),
            onChange: (value) => setPeriod(PERIODS.find((candidate) => candidate === value)),
          },
        ]}
        extra={
          <>
            {readsPeople ? (
              <PersonFilter label={t('audit-log.filter.person')} value={person} onChange={setPerson} />
            ) : null}
            {period === 'custom' ? (
              <>
                {time('from')}
                {time('to')}
              </>
            ) : null}
            {exports ? (
              <Dropdown
                trigger={['click']}
                menu={{
                  items: (['csv', 'ndjson'] as const).map((format) => ({
                    key: format,
                    label: t(`audit-log.export.${format}`),
                    onClick: () => save(exportAddress(format, query)),
                  })),
                }}
              >
                <Button className="bk-filter-end">{t('audit-log.export')}</Button>
              </Dropdown>
            ) : null}
          </>
        }
      />
      <details className="bk-technical bk-filter-more">
        <summary>{t('audit-log.filter.more')}</summary>
        <Form<Filters>
          form={form}
          name="bk-audit-filters"
          layout="vertical"
          onFinish={(values) => setMore(filterQuery(values))}
        >
          <Flex gap="small" wrap align="flex-end">
            <Form.Item label={t('audit-log.recordId')} name="recordId" rules={[id]}>
              <Input />
            </Form.Item>
            {readsPeople ? null : (
              <Form.Item label={t('audit-log.actorId')} name="actorId" rules={[id]}>
                <Input />
              </Form.Item>
            )}
            <Form.Item label={t('audit-log.requestId')} name="requestId">
              <Input />
            </Form.Item>
            <Form.Item>
              <Button htmlType="submit">{t('audit-log.filter.apply')}</Button>
            </Form.Item>
          </Flex>
        </Form>
      </details>
      {filtered && Object.keys(more).length > 0 ? (
        <Button type="link" onClick={clear}>
          {t('audit-log.filter.clear')}
        </Button>
      ) : null}
      {list.error === undefined ? null : (
        <>
          <Refusal error={list.error} title={t('audit-log.loadError')} />
          <Button onClick={list.refresh}>{t('audit-log.retry')}</Button>
        </>
      )}
      {list.loading ? <Skeleton active paragraph={{ rows: 8 }} /> : null}
      {!list.loading && list.error === undefined && list.rows.length === 0 ? (
        <EmptyState
          title={t(filtered ? 'audit-log.noEntries' : 'audit-log.nothingYet')}
          text={t(filtered ? 'audit-log.noEntriesText' : 'audit-log.nothingYetText')}
          action={filtered ? <Button onClick={clear}>{t('audit-log.filter.clear')}</Button> : undefined}
        />
      ) : null}
      <EntryList entries={list.rows} onOpen={open} />
      <Pager list={list} />
      {entry === undefined ? null : <EntryDetail key={entry} id={entry} onClose={() => open(undefined)} />}
    </>
  );
}
