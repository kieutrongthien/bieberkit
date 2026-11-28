/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/lib/usePeople.ts
 * @description What the users screens read with: the calls of the people, a date in the language of the person, and whether a person may be changed here (UI-27).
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

import { useAdminClient, useCan, useLanguage } from '@bieberkit/admin-antd';
import { formatDateTime } from '@bieberkit/admin-core';
import { useMemo } from 'react';
import { peopleApi } from './people.ts';
import type { PeopleApi, Person } from './people.ts';

export function usePeopleApi(): PeopleApi {
  const client = useAdminClient();
  return useMemo(() => peopleApi(client), [client]);
}

export function useDate(): (instant: string) => string {
  const { locale } = useLanguage();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (instant) => formatDateTime(locale, instant, zone);
}

/** A person of a provider keeps their name, email and state there, unless one holds the permission to override (IDN-02). */
export function useManagedElsewhere(person: Person): boolean {
  const override = useCan('users.override-external');
  return person.source !== 'local' && !override;
}
