/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/components/NoteItem.tsx
 * @description One notification of the inbox: its level, whether it is new, what it says and when it came (UI-30).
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

import { StatusBadge, useText, When } from '@bieberkit/admin-antd';
import type { JSX, ReactNode } from 'react';
import { toneOf } from '../lib/inbox.ts';
import type { Note } from '../lib/inbox.ts';

export function NoteItem(props: { readonly note: Note; readonly actions?: ReactNode }): JSX.Element {
  const { note } = props;
  const t = useText();
  return (
    <li className={note.read ? 'bk-feed-item' : 'bk-feed-item bk-feed-new'}>
      <div className="bk-feed-body">
        <div className="bk-feed-title">
          {note.read ? null : <StatusBadge tone="info">{t('notifications.unread')}</StatusBadge>}
          {note.read ? <span>{note.title}</span> : <strong>{note.title}</strong>}
        </div>
        {note.body === '' ? null : <p className="bk-feed-text">{note.body}</p>}
        {note.link === undefined ? null : (
          <div>
            <a href={note.link} target="_blank" rel="noreferrer">
              {t('notifications.open')}
            </a>
          </div>
        )}
        <small className="bk-feed-meta">
          <StatusBadge tone={toneOf(note.level)}>{t(`notifications.level.${note.level}`)}</StatusBadge>
          {note.createdAt === '' ? null : <When at={note.createdAt} />}
        </small>
      </div>
      {props.actions === undefined ? null : <div className="bk-feed-actions">{props.actions}</div>}
    </li>
  );
}
