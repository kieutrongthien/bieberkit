/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/tabs/NoteList.tsx
 * @description The notifications of the person, all or the unread ones, marked as read or deleted (UI-30, NTF-01 to NTF-03).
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

import { DataList, Pager, Refusal, useAction, useCursorList, useLanguage, useText } from '@bieberkit/admin-antd';
import { Button, Flex, Segmented, Tag, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { INBOX, readNote } from '../lib/inbox.ts';
import type { Note } from '../lib/inbox.ts';
import { useCountChanged, useInboxApi } from '../lib/useInbox.ts';

const COLORS: Readonly<Record<string, string>> = { success: 'green', warning: 'gold', error: 'red' };

export function NoteList(): JSX.Element {
  const t = useText();
  const { locale } = useLanguage();
  const api = useInboxApi();
  const counted = useCountChanged();
  const { run, busy, failure } = useAction();
  const [unread, setUnread] = useState(false);
  const list = useCursorList<Note>({
    path: INBOX,
    query: { pageSize: 20, unread: unread ? true : undefined },
    read: readNote,
  });
  const change = async (task: () => Promise<void>): Promise<void> => {
    if (!(await run(task))) return;
    list.refresh();
    counted();
  };
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <>
      <Flex gap="small" wrap justify="space-between" style={{ marginBottom: 12 }}>
        <Segmented<string>
          aria-label={t('notifications.show')}
          value={unread ? 'unread' : 'all'}
          onChange={(next) => setUnread(next === 'unread')}
          options={[
            { value: 'all', label: t('notifications.show.all') },
            { value: 'unread', label: t('notifications.show.unread') },
          ]}
        />
        <Button loading={busy} onClick={() => void change(() => api.markAllRead())}>
          {t('notifications.readAll')}
        </Button>
      </Flex>
      {failure === undefined ? null : <Refusal error={failure} />}
      {list.error === undefined ? null : <Refusal error={list.error} title={t('notifications.loadError')} />}
      <DataList<Note>
        label={t('notifications.nav')}
        rows={list.rows}
        rowKey={(note) => note.id}
        loading={list.loading}
        empty={t(unread ? 'notifications.noneUnread' : 'notifications.none')}
        columns={[
          {
            key: 'title',
            title: t('notifications.column.message'),
            render: (note) => (
              <>
                <Typography.Text strong={!note.read}>{note.title}</Typography.Text>
                {note.read ? null : <Tag style={{ marginInlineStart: 8 }}>{t('notifications.unread')}</Tag>}
                {note.body === '' ? null : <div style={{ whiteSpace: 'pre-line' }}>{note.body}</div>}
                {note.link === undefined ? null : (
                  <div>
                    <a href={note.link} target="_blank" rel="noreferrer">
                      {t('notifications.open')}
                    </a>
                  </div>
                )}
              </>
            ),
          },
          {
            key: 'level',
            title: t('notifications.column.level'),
            render: (note) => (
              <Tag color={COLORS[note.level] ?? 'default'}>{t(`notifications.level.${note.level}`)}</Tag>
            ),
          },
          {
            key: 'received',
            title: t('notifications.column.received'),
            render: (note) => (note.createdAt === '' ? '' : date.format(new Date(note.createdAt))),
          },
        ]}
        actions={(note) => (
          <Flex gap="small" wrap>
            {note.read ? null : (
              <Button
                size="small"
                disabled={busy}
                aria-label={t('notifications.read.named', { name: note.title })}
                onClick={() => void change(() => api.markRead(note.id))}
              >
                {t('notifications.read')}
              </Button>
            )}
            <Button
              size="small"
              disabled={busy}
              aria-label={t('notifications.delete.named', { name: note.title })}
              onClick={() => void change(() => api.remove(note.id))}
            >
              {t('notifications.delete')}
            </Button>
          </Flex>
        )}
      />
      <Pager list={list} />
    </>
  );
}
