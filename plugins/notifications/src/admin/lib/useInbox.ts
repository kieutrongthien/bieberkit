/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/lib/useInbox.ts
 * @description What the notification screens read with: the calls, the count of unread ones, and reading again after a change (UI-30).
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

import { useAdminClient, useRealtimeUp, useSignals } from '@bieberkit/admin-antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { changesUnread, inboxApi, unreadPoll } from './inbox.ts';
import type { InboxApi } from './inbox.ts';

const UNREAD = ['notifications', 'unread'] as const;

export function useInboxApi(): InboxApi {
  const client = useAdminClient();
  return useMemo(() => inboxApi(client), [client]);
}

export function useUnread(): UseQueryResult<number> {
  const api = useInboxApi();
  const queries = useQueryClient();
  // With the stream open, a signal says when a notification came; without it the count is read again each minute (RT-02, RT-03).
  useSignals((signal) => {
    if (changesUnread(signal)) void queries.invalidateQueries({ queryKey: UNREAD });
  });
  return useQuery({ queryKey: UNREAD, queryFn: () => api.unread(), refetchInterval: unreadPoll(useRealtimeUp()) });
}

/** Reads the count again, after a notification was read or deleted. */
export function useCountChanged(): () => void {
  const queries = useQueryClient();
  return useCallback(() => void queries.invalidateQueries({ queryKey: UNREAD }), [queries]);
}
