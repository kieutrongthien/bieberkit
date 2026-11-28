/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/components/PermissionPicker.tsx
 * @description The permissions of the project by module, each a box, with one box for a whole module (ROL-02, UI-28).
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

import { useText } from '@bieberkit/admin-antd';
import { Checkbox, Flex } from 'antd';
import type { JSX } from 'react';
import { byModule } from '../lib/roles.ts';
import type { Permission } from '../lib/roles.ts';
import styles from './roles.module.css';

export function PermissionPicker(props: {
  readonly permissions: readonly Permission[];
  readonly disabled?: boolean;
  readonly value?: readonly string[];
  readonly onChange?: (value: string[]) => void;
}): JSX.Element {
  const t = useText();
  const chosen = new Set(props.value);
  const set = (names: readonly string[], on: boolean): void => {
    const next = new Set(chosen);
    for (const name of names) {
      if (on) next.add(name);
      else next.delete(name);
    }
    props.onChange?.([...next]);
  };
  return (
    <div className={styles.modules}>
      {byModule(props.permissions).map(([module, names]) => {
        const held = names.filter((name) => chosen.has(name)).length;
        return (
          <fieldset key={module} className={styles.module} disabled={props.disabled}>
            <legend>
              <Checkbox
                aria-label={t('roles.wholeModule', { module })}
                checked={held === names.length}
                disabled={props.disabled === true}
                indeterminate={held > 0 && held < names.length}
                onChange={(event) => set(names, event.target.checked)}
              >
                {module}
              </Checkbox>
            </legend>
            <Flex vertical gap={4}>
              {names.map((name) => (
                <Checkbox
                  key={name}
                  disabled={props.disabled === true}
                  checked={chosen.has(name)}
                  onChange={(event) => set([name], event.target.checked)}
                >
                  {name}
                </Checkbox>
              ))}
            </Flex>
          </fieldset>
        );
      })}
    </div>
  );
}
