/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/lib/usePersonActions.ts
 * @description What a person may do to the account of another from the list and from its page, and what each does (UI-27, USR-05 to USR-10).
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

import { useAction, useCan, useText } from '@bieberkit/admin-antd';
import { useState } from 'react';
import type { Person } from './people.ts';
import { usePeopleApi } from './usePeople.ts';

export interface PersonAction {
  readonly key: 'enable' | 'disable' | 'invite' | 'password';
  readonly label: string;
  readonly run: () => void;
}

export interface PersonActions {
  /** The actions that the person may take on this account, the usual one first. */
  readonly actionsOf: (person: Person) => readonly PersonAction[];
  /** The account that waits for the reason of its disabling. */
  readonly disabling: Person | undefined;
  readonly cancelDisable: () => void;
  readonly disable: (reason: string) => void;
  readonly busy: boolean;
  readonly failure: unknown;
}

export function usePersonActions(changed: () => void): PersonActions {
  const t = useText();
  const api = usePeopleApi();
  const manages = useCan('users.manage');
  const overrides = useCan('users.override-external');
  const { run, busy, failure } = useAction();
  const [disabling, setDisabling] = useState<Person | undefined>();

  const doing = async (task: () => Promise<void>, done: string): Promise<void> => {
    if (await run(task, t(done))) changed();
  };
  const act = (task: () => Promise<void>, done: string): void => void doing(task, done);

  const actionsOf = (person: Person): PersonAction[] => {
    if (!manages) return [];
    const actions: PersonAction[] = [];
    // A person of a provider keeps their state there, unless one holds the permission to override (IDN-02).
    if (person.source === 'local' || overrides) {
      actions.push(
        person.status === 'disabled'
          ? {
              key: 'enable',
              label: t('users.person.enable'),
              run: () => act(() => api.enable(person.id), 'users.person.enabled'),
            }
          : { key: 'disable', label: t('users.person.disable'), run: () => setDisabling(person) },
      );
    }
    if (person.status === 'invited') {
      actions.push({
        key: 'invite',
        label: t('users.person.invite'),
        run: () => act(() => api.resendInvite(person.id), 'users.person.inviteSent'),
      });
    }
    if (person.status === 'active') {
      actions.push({
        key: 'password',
        label: t('users.person.passwordLink'),
        run: () => act(() => api.resetPassword(person.id), 'users.person.passwordLinkSent'),
      });
    }
    return actions;
  };

  return {
    actionsOf,
    disabling,
    cancelDisable: () => setDisabling(undefined),
    disable: (reason) => {
      const person = disabling;
      setDisabling(undefined);
      if (person !== undefined) act(() => api.disable(person.id, reason), 'users.person.disabledDone');
    },
    busy,
    failure,
  };
}
