/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/components/PermissionList.tsx
 * @description What a role grants, as a text to read: its permissions by area, each by its name (UI-28, UI-39).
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
import { Typography } from 'antd';
import type { JSX } from 'react';
import { byModule } from '../lib/roles.ts';

export function PermissionList(props: { readonly permissions: readonly string[] }): JSX.Element {
  const t = useText();
  const label = useCodeLabel();
  if (props.permissions.length === 0)
    return <Typography.Text type="secondary">{t('roles.permissions.none')}</Typography.Text>;
  const areas = byModule(props.permissions.map((name) => ({ name, module: name.split('.')[0] ?? name })));
  return (
    <div className="bk-areas">
      {areas.map(([module, names]) => (
        <section key={module} className="bk-area">
          <h3>{label('module', module)}</h3>
          <ul>
            {names.map((name) => (
              <li key={name} title={name}>
                <span>{label('permission', name)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
