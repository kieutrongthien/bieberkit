/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/components/Bell.tsx
 * @description The bell of the header: how many notifications are new, the last ones, and the way to the inbox (UI-30).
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

import { Icon, useAdminNavigate, useLanguage, useText } from '@bieberkit/admin-antd';
import { formatDateTime } from '@bieberkit/admin-core';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { countText } from '../lib/inbox.ts';
import { useCountChanged, useInboxApi, useUnread } from '../lib/useInbox.ts';

/** How many of the last notifications the bell shows. */
const SHOWN = 5;

export default function Bell(): JSX.Element {
  const t = useText();
  const { locale } = useLanguage();
  const api = useInboxApi();
  const counted = useCountChanged();
  const navigate = useAdminNavigate();
  const count = useUnread().data ?? 0;
  const [open, setOpen] = useState(false);
  // Read when the bell is opened, and again each time, so that it shows what is there now.
  const latest = useQuery({
    queryKey: ['notifications', 'latest'],
    queryFn: () => api.latest(SHOWN),
    enabled: open,
    gcTime: 0,
  });
  const time = (at: string): string =>
    at === '' ? '' : formatDateTime(locale, at, Intl.DateTimeFormat().resolvedOptions().timeZone);
  const read = async (id: string): Promise<void> => {
    await api.markRead(id);
    counted();
  };
  const notes: NonNullable<MenuProps['items']> = (latest.data ?? []).map((note) => ({
    key: note.id,
    label: (
      <span className="bk-bell-item">
        {note.read ? (
          <span>{note.title}</span>
        ) : (
          <strong>
            {note.title}
            <span className="bk-sr-only">{`, ${t('notifications.unread')}`}</span>
          </strong>
        )}
        <small>{time(note.createdAt)}</small>
      </span>
    ),
    onClick: () => {
      if (!note.read) void read(note.id);
      navigate('/inbox');
    },
  }));
  const items: NonNullable<MenuProps['items']> = [
    ...(notes.length > 0
      ? notes
      : [
          {
            key: 'none',
            disabled: true,
            label: t(latest.isPending ? 'notifications.bell.reading' : 'notifications.none'),
          },
        ]),
    { type: 'divider' },
    { key: 'all', label: t('notifications.bell.all'), onClick: () => navigate('/inbox') },
  ];
  return (
    <Dropdown trigger={['click']} open={open} onOpenChange={setOpen} menu={{ items }} placement="bottomRight">
      <span>
        <Badge count={count === 0 ? 0 : countText(count)} size="small">
          <Button
            type="text"
            aria-label={t('notifications.bell', { count: countText(count) })}
            aria-haspopup="menu"
            aria-expanded={open}
            icon={<Icon names={['bell']} />}
          />
        </Badge>
      </span>
    </Dropdown>
  );
}
