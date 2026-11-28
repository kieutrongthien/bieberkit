/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/tabs/History.tsx
 * @description The history of one record on its page: what was done to it, as sentences, newest first (UI-03, UI-39).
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

import { EmptyState, useAdminClient, useCodeLabel, useText } from '@bieberkit/admin-antd';
import type { RecordTabProps } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Result, Skeleton } from 'antd';
import type { JSX } from 'react';
import { EntryList } from '../components/EntryList.tsx';
import { readHistory } from '../lib/history.ts';
import { changedFields } from '../lib/log.ts';

/** A person who may not read the audit log is told so and nothing else. */
export function History(props: RecordTabProps): JSX.Element {
  const { entity, id } = props;
  const client = useAdminClient();
  const t = useText();
  const label = useCodeLabel();
  const history = useQuery({
    queryKey: ['audit-log', entity.name, id],
    queryFn: () => readHistory(client, entity.name, id),
    retry: false,
    // A save makes the history longer, so what was read is not kept once the tab is gone.
    gcTime: 0,
  });
  if (history.isPending) return <Skeleton active />;
  if (history.isError)
    return <Result status="warning" title={t('audit-log.denied')} subTitle={history.error.message} />;
  if (history.data.length === 0) return <EmptyState title={t('audit-log.none')} />;
  return (
    <EntryList
      entries={history.data}
      note={(entry) => {
        const fields = changedFields(entry.data);
        return fields.length === 0
          ? ''
          : t('audit-log.history.fields', { fields: fields.map((field) => label('value', field)).join(', ') });
      }}
    />
  );
}
