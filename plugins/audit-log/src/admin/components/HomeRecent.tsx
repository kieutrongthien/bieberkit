/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/components/HomeRecent.tsx
 * @description The block of the home page of the audit log: the last changes, as sentences (UI-24).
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

import { AdminLink, EmptyState, Refusal, useAdminClient, useText } from '@bieberkit/admin-antd';
import { listOf, queryOf } from '@bieberkit/admin-core';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from 'antd';
import type { JSX } from 'react';
import { ENTRIES, readEntry } from '../lib/log.ts';
import { EntryList } from './EntryList.tsx';

const SHOWN = 5;

export function HomeRecent(): JSX.Element {
  const t = useText();
  const client = useAdminClient();
  const entries = useQuery({
    queryKey: ['audit-log', 'home'],
    queryFn: async () =>
      listOf(await client.request('GET', `${ENTRIES}${queryOf({ pageSize: SHOWN })}`), readEntry).rows,
  });
  if (entries.isPending) return <Skeleton active paragraph={{ rows: 4 }} />;
  if (entries.isError) return <Refusal error={entries.error} />;
  if (entries.data.length === 0) return <EmptyState title={t('audit-log.nothingYet')} />;
  return (
    <>
      <EntryList entries={entries.data} />
      <p className="bk-home-more">
        <AdminLink to="/audit-log">{t('audit-log.home.open')}</AdminLink>
      </p>
    </>
  );
}
