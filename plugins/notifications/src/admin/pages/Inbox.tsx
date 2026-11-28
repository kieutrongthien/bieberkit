/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/pages/Inbox.tsx
 * @description The inbox at `/inbox`: the notifications of the person, and what they receive (UI-30, UI-35 slot 2).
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

import { useAdminNavigate, useAdminSearch, useText } from '@bieberkit/admin-antd';
import { Tabs } from 'antd';
import type { JSX } from 'react';
import { NoteList } from '../tabs/NoteList.tsx';
import { Preferences } from '../tabs/Preferences.tsx';

export default function Inbox(): JSX.Element {
  const t = useText();
  const navigate = useAdminNavigate();
  const { tab } = useAdminSearch();
  return (
    <Tabs
      type="card"
      className="bk-tabs bk-tabs-wrap"
      destroyOnHidden
      activeKey={tab === 'preferences' ? 'preferences' : 'inbox'}
      onChange={(next) => navigate('/inbox', { search: { tab: next }, replace: true })}
      items={[
        { key: 'inbox', label: t('notifications.tab.inbox'), children: <NoteList /> },
        { key: 'preferences', label: t('notifications.tab.preferences'), children: <Preferences /> },
      ]}
    />
  );
}
