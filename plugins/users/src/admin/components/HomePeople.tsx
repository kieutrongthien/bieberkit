/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/components/HomePeople.tsx
 * @description The block of the home page about people: how many there are, how many wait for their invitation, and adding one (UI-24).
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

import { AdminLink, Refusal, useCan, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Flex, Skeleton } from 'antd';
import type { JSX } from 'react';
import { usePeopleApi } from '../lib/usePeople.ts';

export function HomePeople(): JSX.Element {
  const t = useText();
  const api = usePeopleApi();
  const manages = useCan('users.manage');
  const counts = useQuery({ queryKey: ['users', 'home'], queryFn: () => api.counts() });
  if (counts.isPending) return <Skeleton active paragraph={{ rows: 2 }} />;
  if (counts.isError) return <Refusal error={counts.error} />;
  return (
    <>
      <dl className="bk-home-numbers">
        <div>
          <dt>{t('users.home.total')}</dt>
          <dd>{counts.data.total}</dd>
        </div>
        <div>
          <dt>{t('users.home.invited')}</dt>
          <dd>{counts.data.invited}</dd>
        </div>
      </dl>
      <Flex gap="middle" wrap>
        <AdminLink to="/users">{t('users.home.see')}</AdminLink>
        {manages ? (
          <AdminLink to="/users" search={{ add: '1' }}>
            {t('users.add')}
          </AdminLink>
        ) : null}
      </Flex>
    </>
  );
}
