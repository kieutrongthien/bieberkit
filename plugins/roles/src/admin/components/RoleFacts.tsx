/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/components/RoleFacts.tsx
 * @description A role as a text, for a person who may read roles and not change them (UI-28, UI-40).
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

import { FormSection, useText } from '@bieberkit/admin-antd';
import type { JSX } from 'react';
import type { Role } from '../lib/roles.ts';
import { PermissionList } from './PermissionList.tsx';

export function RoleFacts(props: { readonly role: Role }): JSX.Element {
  const t = useText();
  const { role } = props;
  return (
    <>
      <FormSection title={t('roles.section.role')} description={t('roles.section.role.help')}>
        <dl className="bk-facts">
          <div>
            <dt>{t('roles.requireMfa.short')}</dt>
            <dd>{t(role.requireMfa ? 'roles.rule.on' : 'roles.rule.off')}</dd>
          </div>
          <div>
            <dt>{t('roles.ipRestricted.short')}</dt>
            <dd>{t(role.ipRestricted ? 'roles.rule.on' : 'roles.rule.off')}</dd>
          </div>
        </dl>
      </FormSection>
      <FormSection title={t('roles.section.permissions')} description={t('roles.section.permissions.help')}>
        <PermissionList permissions={role.permissions} />
      </FormSection>
    </>
  );
}
