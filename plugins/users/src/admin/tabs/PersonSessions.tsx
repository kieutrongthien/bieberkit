/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/tabs/PersonSessions.tsx
 * @description The sessions of a person: where they are signed in, and ending one or all of them (UI-27, USR-08).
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

import { DataList, EmptyState, Refusal, useAction, useConfirm, useText, When } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button } from 'antd';
import type { JSX } from 'react';
import type { PersonSession } from '../lib/people.ts';
import { deviceOf } from '../lib/rules.ts';
import { usePeopleApi } from '../lib/usePeople.ts';

export function PersonSessions(props: { readonly id: string }): JSX.Element {
  const { id } = props;
  const t = useText();
  const api = usePeopleApi();
  const confirm = useConfirm();
  const { run, busy, failure } = useAction();
  const sessions = useQuery({ queryKey: ['users', 'sessions', id], queryFn: () => api.sessions(id) });
  const end = async (task: () => Promise<void>): Promise<void> => {
    if (await run(task, t('users.person.ended'))) await sessions.refetch();
  };
  const endAll = async (): Promise<void> => {
    const yes = await confirm({
      title: t('users.person.endAllAsk'),
      text: t('users.person.endAllText'),
      confirm: t('users.person.endAll'),
      danger: true,
    });
    if (yes) await end(() => api.endSessions(id));
  };
  const rows = sessions.data ?? [];
  return (
    <>
      {failure === undefined ? null : <Refusal error={failure} />}
      <DataList<PersonSession>
        label={t('users.person.tab.sessions')}
        rows={rows}
        rowKey={(session) => session.id}
        loading={sessions.isPending}
        error={sessions.error ?? undefined}
        onRetry={() => void sessions.refetch()}
        empty={<EmptyState title={t('users.person.noSessions')} text={t('users.person.noSessionsText')} />}
        columns={[
          {
            key: 'device',
            title: t('users.column.device'),
            render: (session) => deviceOf(session.userAgent) || t('users.sessions.unknownDevice'),
          },
          {
            key: 'address',
            title: t('users.column.address'),
            render: (session) => session.ip || t('users.sessions.unknownAddress'),
          },
          { key: 'started', title: t('users.column.started'), render: (session) => <When at={session.createdAt} /> },
          { key: 'used', title: t('users.column.used'), render: (session) => <When at={session.lastUsedAt} /> },
        ]}
        actions={(session) => (
          <Button size="small" disabled={busy} onClick={() => void end(() => api.endSession(id, session.id))}>
            {t('users.sessions.end')}
          </Button>
        )}
      />
      {rows.length === 0 ? null : (
        <Button danger style={{ marginTop: 16 }} loading={busy} onClick={() => void endAll()}>
          {t('users.person.endAll')}
        </Button>
      )}
    </>
  );
}
