/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/components/EntryDetail.tsx
 * @description One entry of the audit log: its sentence, who and when, what it changed and its technical details (UI-32, UI-39).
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

import { Refusal, Technical, useLanguage, useText } from '@bieberkit/admin-antd';
import { formatDateTime } from '@bieberkit/admin-core';
import { useQuery } from '@tanstack/react-query';
import { Drawer, Result, Skeleton } from 'antd';
import type { JSX } from 'react';
import type { LogEntry } from '../lib/log.ts';
import { useLogApi } from '../lib/useLog.ts';
import { useWords } from '../lib/useSentence.ts';
import { Changes } from './Changes.tsx';

function Facts(props: { readonly entry: LogEntry }): JSX.Element {
  const { entry } = props;
  const t = useText();
  const { locale } = useLanguage();
  const words = useWords();
  const facts: readonly (readonly [string, string])[] = [
    ['audit-log.column.at', formatDateTime(locale, entry.at, Intl.DateTimeFormat().resolvedOptions().timeZone)],
    ['audit-log.column.who', words.who(entry)],
    ['audit-log.column.entity', entry.entity === '' ? '' : words.kind(entry.entity)],
    ['audit-log.reason', entry.reason],
  ];
  const technical: readonly (readonly [string, string])[] = [
    ['audit-log.column.action', entry.action],
    ['audit-log.entityCode', entry.entity],
    ['audit-log.recordId', entry.recordId],
    ['audit-log.actorId', entry.actorId],
    ['audit-log.requestId', entry.requestId],
    ['audit-log.data', entry.data === null || entry.data === undefined ? '' : JSON.stringify(entry.data)],
  ];
  return (
    <>
      <dl className="bk-facts">
        {facts
          .filter(([, value]) => value !== '')
          .map(([key, value]) => (
            <div key={key}>
              <dt>{t(key)}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
      <Changes entry={entry} />
      <Technical
        items={technical.filter(([, value]) => value !== '').map(([key, value]) => ({ label: t(key), value }))}
      />
    </>
  );
}

export function EntryDetail(props: { readonly id: string; readonly onClose: () => void }): JSX.Element {
  const t = useText();
  const api = useLogApi();
  const words = useWords();
  const found = useQuery({
    queryKey: ['audit-log', 'entry', props.id],
    queryFn: async () => (await api.entry(props.id)) ?? null,
  });
  return (
    <Drawer open size="large" title={t('audit-log.entry')} onClose={props.onClose}>
      {found.isPending ? <Skeleton active /> : null}
      {found.isError ? <Refusal error={found.error} /> : null}
      {found.data === null ? <Result status="404" title={t('audit-log.missing')} /> : null}
      {found.data ? (
        <>
          <p className="bk-feed-sentence">{words.sentence(found.data)}</p>
          <Facts entry={found.data} />
        </>
      ) : null}
    </Drawer>
  );
}
