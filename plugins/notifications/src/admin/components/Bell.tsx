/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/components/Bell.tsx
 * @description The bell of the header: how many notifications are unread, and the way to the inbox (UI-30, NTF-02, UI-35 slot 3).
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

import { Icon, useAdminNavigate, useText } from '@bieberkit/admin-antd';
import { Badge, Button } from 'antd';
import type { JSX } from 'react';
import { countText } from '../lib/inbox.ts';
import { useUnread } from '../lib/useInbox.ts';

export default function Bell(): JSX.Element {
  const t = useText();
  const navigate = useAdminNavigate();
  const count = useUnread().data ?? 0;
  return (
    <Badge count={count === 0 ? 0 : countText(count)} size="small">
      <Button
        type="text"
        aria-label={t('notifications.bell', { count: countText(count) })}
        icon={<Icon names={['bell']} />}
        onClick={() => navigate('/inbox')}
      />
    </Badge>
  );
}
