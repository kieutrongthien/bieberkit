/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/components/EntryList.tsx
 * @description Entries of the audit log as sentences, under the day that they happened (UI-32).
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

import { useLanguage, useText, When } from '@bieberkit/admin-antd';
import { Button } from 'antd';
import type { JSX } from 'react';
import type { LogEntry } from '../lib/log.ts';
import { byDay, dayOf } from '../lib/sentence.ts';
import { useWords } from '../lib/useSentence.ts';

export function EntryList(props: {
  readonly entries: readonly LogEntry[];
  /** Opens one entry. Without it the sentences are text. */
  readonly onOpen?: (id: string) => void;
  /** What follows each sentence, such as the fields that changed. */
  readonly note?: (entry: LogEntry) => string;
}): JSX.Element {
  const t = useText();
  const { locale } = useLanguage();
  const words = useWords();
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const full = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });
  const hour = new Intl.DateTimeFormat(locale, { timeStyle: 'short' });
  const dayName = (day: string, first: string): string => {
    if (day === dayOf(now.toISOString())) return t('audit-log.day.today');
    if (day === dayOf(yesterday.toISOString())) return t('audit-log.day.yesterday');
    return full.format(new Date(first));
  };
  return (
    <div className="bk-feed">
      {byDay(props.entries).map((group) => (
        <section key={group.day} className="bk-feed-day">
          <h2>{dayName(group.day, group.entries[0]?.at ?? '')}</h2>
          <ol>
            {group.entries.map((entry) => {
              const note = props.note?.(entry) ?? (entry.entity === '' ? '' : words.kind(entry.entity));
              const sentence = words.sentence(entry);
              return (
                <li key={entry.id} className="bk-feed-item">
                  <time dateTime={entry.at}>{entry.at === '' ? '' : hour.format(new Date(entry.at))}</time>
                  <div className="bk-feed-body">
                    {props.onOpen === undefined ? (
                      <span>{sentence}</span>
                    ) : (
                      <Button type="link" className="bk-feed-open" onClick={() => props.onOpen?.(entry.id)}>
                        {sentence}
                      </Button>
                    )}
                    <small>
                      {note}
                      {note === '' ? null : ' · '}
                      <When at={entry.at} />
                    </small>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
