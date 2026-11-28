/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/components/PermissionPicker.tsx
 * @description The permissions of a role by area, each by its name: found by a search, chosen one by one or a whole area at once (UI-28, UI-39).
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

import { useCodeLabel, useText } from '@bieberkit/admin-antd';
import { Checkbox, Flex, Input, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { byModule, matching } from '../lib/roles.ts';
import type { Permission } from '../lib/roles.ts';
import styles from './roles.module.css';

export function PermissionPicker(props: {
  readonly permissions: readonly Permission[];
  readonly value?: readonly string[];
  readonly onChange?: (value: string[]) => void;
}): JSX.Element {
  const t = useText();
  const label = useCodeLabel();
  const [q, setQ] = useState('');
  const chosen = new Set(props.value);
  const set = (names: readonly string[], on: boolean): void => {
    const next = new Set(chosen);
    for (const name of names) {
      if (on) next.add(name);
      else next.delete(name);
    }
    props.onChange?.([...next]);
  };
  const shown = byModule(matching(props.permissions, q, (name) => label('permission', name)));
  return (
    <Flex vertical gap={12}>
      <Flex gap={12} wrap align="center" justify="space-between">
        <Input
          type="search"
          className={styles.search}
          aria-label={t('roles.permissions.search')}
          placeholder={t('roles.permissions.search')}
          value={q}
          onChange={(event) => setQ(event.target.value)}
          // Enter here is part of the search, and must not save the form around it.
          onPressEnter={(event) => event.preventDefault()}
        />
        <Typography.Text type="secondary" role="status">
          {t('roles.permissions.chosen', { count: chosen.size, total: props.permissions.length })}
        </Typography.Text>
      </Flex>
      {shown.length === 0 ? <Typography.Text>{t('roles.permissions.nothing')}</Typography.Text> : null}
      <div className={styles.modules}>
        {shown.map(([module, names]) => {
          const held = names.filter((name) => chosen.has(name)).length;
          const area = label('module', module);
          return (
            <fieldset key={module} className={styles.module}>
              <legend>
                <Checkbox
                  aria-label={t('roles.wholeModule', { module: area })}
                  checked={held === names.length}
                  indeterminate={held > 0 && held < names.length}
                  onChange={(event) => set(names, event.target.checked)}
                >
                  {area}
                </Checkbox>
                <small className={styles.count}>{`${String(held)}/${String(names.length)}`}</small>
              </legend>
              <Flex vertical gap={4}>
                {names.map((name) => (
                  // The code is in a tooltip, for the developer who looks for it (UI-39).
                  <span key={name} title={name}>
                    <Checkbox checked={chosen.has(name)} onChange={(event) => set([name], event.target.checked)}>
                      {label('permission', name)}
                    </Checkbox>
                  </span>
                ))}
              </Flex>
            </fieldset>
          );
        })}
      </div>
    </Flex>
  );
}
