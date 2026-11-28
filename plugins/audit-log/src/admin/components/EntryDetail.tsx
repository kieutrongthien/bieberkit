/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/components/EntryDetail.tsx
 * @description One entry: who did what to which record, why, the fields that changed, and all that it holds (UI-32, AUD-02).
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

import { Refusal, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Descriptions, Drawer, Result, Skeleton, Typography } from 'antd';
import type { JSX } from 'react';
import { changedFields } from '../lib/log.ts';
import type { LogEntry } from '../lib/log.ts';
import { useLogApi, useTime } from '../lib/useLog.ts';

function Facts(props: { readonly entry: LogEntry }): JSX.Element {
  const { entry } = props;
  const t = useText();
  const time = useTime();
  const fields = changedFields(entry.data);
  const rows: readonly (readonly [string, string])[] = [
    ['audit-log.column.at', time(entry.at)],
    ['audit-log.column.who', entry.who || t('audit-log.system')],
    ['audit-log.actorId', entry.actorId],
    ['audit-log.column.entity', entry.entity],
    ['audit-log.recordId', entry.recordId],
    ['audit-log.reason', entry.reason],
    ['audit-log.requestId', entry.requestId],
    ['audit-log.changed', fields.join(', ')],
  ];
  return (
    <>
      <Descriptions
        column={1}
        size="small"
        items={rows
          .filter(([, value]) => value !== '')
          .map(([key, value]) => ({
            key,
            label: t(key),
            children: <span style={{ overflowWrap: 'anywhere' }}>{value}</span>,
          }))}
      />
      {entry.data === null || entry.data === undefined ? null : (
        <>
          <Typography.Title level={3}>{t('audit-log.data')}</Typography.Title>
          <pre
            tabIndex={0}
            aria-label={t('audit-log.data')}
            style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxHeight: 360, overflow: 'auto' }}
          >
            {JSON.stringify(entry.data, null, 2)}
          </pre>
        </>
      )}
    </>
  );
}

export function EntryDetail(props: { readonly id: string; readonly onClose: () => void }): JSX.Element {
  const t = useText();
  const api = useLogApi();
  const found = useQuery({
    queryKey: ['audit-log', 'entry', props.id],
    queryFn: async () => (await api.entry(props.id)) ?? null,
  });
  return (
    <Drawer open size="large" title={found.data?.action ?? t('audit-log.entry')} onClose={props.onClose}>
      {found.isPending ? <Skeleton active /> : null}
      {found.isError ? <Refusal error={found.error} /> : null}
      {found.data === null ? <Result status="404" title={t('audit-log.missing')} /> : null}
      {found.data ? <Facts entry={found.data} /> : null}
    </Drawer>
  );
}
