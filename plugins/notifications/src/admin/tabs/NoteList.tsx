/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/tabs/NoteList.tsx
 * @description The inbox of a person: their notifications, newest first, marked as read or deleted (UI-30).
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

import { EmptyState, Pager, Refusal, useAction, useConfirm, useCursorList, useText } from '@bieberkit/admin-antd';
import { Button, Flex, Segmented, Skeleton } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { NoteItem } from '../components/NoteItem.tsx';
import { INBOX, readNote } from '../lib/inbox.ts';
import type { Note } from '../lib/inbox.ts';
import { useCountChanged, useInboxApi, useUnread } from '../lib/useInbox.ts';

export function NoteList(): JSX.Element {
  const t = useText();
  const api = useInboxApi();
  const counted = useCountChanged();
  const confirm = useConfirm();
  const waiting = useUnread().data ?? 0;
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
  const remove = async (note: Note): Promise<void> => {
    const asked = { title: t('notifications.delete.ask', { name: note.title }), confirm: t('notifications.delete') };
    if (await confirm({ ...asked, danger: true })) await change(() => api.remove(note.id));
  };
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
        {waiting === 0 ? null : (
          <Button loading={busy} onClick={() => void change(() => api.markAllRead())}>
            {t('notifications.readAll')}
          </Button>
        )}
      </Flex>
      {failure === undefined ? null : <Refusal error={failure} />}
      {list.error === undefined ? null : (
        <>
          <Refusal error={list.error} title={t('notifications.loadError')} />
          <Button onClick={list.refresh}>{t('notifications.retry')}</Button>
        </>
      )}
      {list.loading ? <Skeleton active paragraph={{ rows: 6 }} /> : null}
      {!list.loading && list.error === undefined && list.rows.length === 0 ? (
        <EmptyState
          title={t(unread ? 'notifications.noneUnread' : 'notifications.none')}
          text={t(unread ? 'notifications.noneUnreadText' : 'notifications.noneText')}
        />
      ) : null}
      {list.rows.length === 0 ? null : (
        <div className="bk-feed">
          <ol aria-label={t('notifications.nav')}>
            {list.rows.map((note) => (
              <NoteItem
                key={note.id}
                note={note}
                actions={
                  <>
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
                      onClick={() => void remove(note)}
                    >
                      {t('notifications.delete')}
                    </Button>
                  </>
                }
              />
            ))}
          </ol>
        </div>
      )}
      <Pager list={list} />
    </>
  );
}
