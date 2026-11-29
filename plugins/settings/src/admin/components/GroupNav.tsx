/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/components/GroupNav.tsx
 * @description The groups of the settings at the side of the page, or as a choice on a narrow screen, with a mark on each that holds a change that is not saved (UI-29).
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

import { StatusBadge, useText } from '@bieberkit/admin-antd';
import { Grid, Select } from 'antd';
import type { JSX } from 'react';
import styles from './settings.module.css';

export interface GroupEntry {
  readonly id: string;
  readonly name: string;
  /** What waits in the group: a change that is not saved, or one that was refused. */
  readonly waiting?: 'unsaved' | 'refused';
}

export function GroupNav(props: {
  readonly groups: readonly GroupEntry[];
  /** `undefined` while a search shows settings of several groups. */
  readonly chosen: string | undefined;
  readonly onChoose: (group: string) => void;
}): JSX.Element {
  const t = useText();
  const wide = Grid.useBreakpoint().md !== false;
  const noteOf = (group: GroupEntry): string =>
    group.waiting === undefined ? '' : t(`settings.group.${group.waiting}`);
  if (!wide) {
    return (
      <Select
        className={styles.groupSelect}
        aria-label={t('settings.groups')}
        value={props.chosen ?? null}
        placeholder={t('settings.groups')}
        options={props.groups.map((group) => ({
          value: group.id,
          label: group.waiting === undefined ? group.name : `${group.name} (${noteOf(group)})`,
        }))}
        onChange={props.onChoose}
      />
    );
  }
  return (
    <nav aria-label={t('settings.groups')}>
      <ul className={styles.groups}>
        {props.groups.map((group) => (
          <li key={group.id}>
            <button
              type="button"
              className={styles.group}
              {...(group.id === props.chosen ? { 'aria-current': 'page' as const } : {})}
              onClick={() => props.onChoose(group.id)}
            >
              <span>{group.name}</span>
              {group.waiting === undefined ? null : (
                <StatusBadge tone={group.waiting === 'refused' ? 'danger' : 'warning'}>{noteOf(group)}</StatusBadge>
              )}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
