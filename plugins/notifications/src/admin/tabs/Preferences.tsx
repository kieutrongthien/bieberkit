/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/tabs/Preferences.tsx
 * @description What the person receives: for each category, in the admin and by mail (UI-30, NTF-04).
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

import { DataList, Refusal, useAction, useAdminClient, useCan, useText } from '@bieberkit/admin-antd';
import { listOf } from '@bieberkit/admin-core';
import { useQuery } from '@tanstack/react-query';
import { Switch, Typography } from 'antd';
import type { JSX } from 'react';
import { categoriesOf, CHANNELS, INBOX, isOn } from '../lib/inbox.ts';
import { useInboxApi } from '../lib/useInbox.ts';

export function Preferences(): JSX.Element {
  const t = useText();
  const api = useInboxApi();
  const client = useAdminClient();
  const changes = useCan('notifications.update-own');
  const { run, busy, failure } = useAction();
  const choices = useQuery({ queryKey: ['notifications', 'preferences'], queryFn: () => api.preferences() });
  // A category is not declared anywhere: those that the person was sent are the ones to offer.
  const received = useQuery({
    queryKey: ['notifications', 'categories'],
    queryFn: async () =>
      listOf(await client.request('GET', `${INBOX}?pageSize=100`), (row) =>
        typeof row['category'] === 'string' ? row['category'] : undefined,
      ).rows,
  });
  if (choices.isError) return <Refusal error={choices.error} />;
  const made = choices.data ?? [];
  const set = async (category: string, channel: string, enabled: boolean): Promise<void> => {
    if (await run(() => api.choose({ category, channel, enabled }), t('notifications.saved'))) await choices.refetch();
  };
  return (
    <>
      <Typography.Paragraph>{t('notifications.preferences.help')}</Typography.Paragraph>
      {failure === undefined ? null : <Refusal error={failure} />}
      <DataList<string>
        label={t('notifications.tab.preferences')}
        rows={categoriesOf(made, received.data ?? [])}
        rowKey={(category) => category}
        loading={choices.isPending}
        empty={t('notifications.none')}
        columns={[
          { key: 'category', title: t('notifications.column.category'), render: (category) => category },
          ...CHANNELS.map((channel) => ({
            key: channel,
            title: t(`notifications.channel.${channel}`),
            render: (category: string) => (
              <Switch
                aria-label={t('notifications.choice.named', {
                  category,
                  channel: t(`notifications.channel.${channel}`),
                })}
                checked={isOn(made, category, channel)}
                disabled={busy || !changes}
                onChange={(enabled) => void set(category, channel, enabled)}
              />
            ),
          })),
        ]}
      />
    </>
  );
}
