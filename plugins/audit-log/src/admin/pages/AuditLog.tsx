/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/pages/AuditLog.tsx
 * @description The audit log: what was done, as sentences, and the holds that keep entries (UI-32).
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

import { PageHeader, useAdminNavigate, useAdminSearch, useText } from '@bieberkit/admin-antd';
import { Tabs } from 'antd';
import type { JSX } from 'react';
import { Entries } from '../tabs/Entries.tsx';
import { Holds } from '../tabs/Holds.tsx';

export default function AuditLog(): JSX.Element {
  const t = useText();
  const navigate = useAdminNavigate();
  const { tab } = useAdminSearch();
  return (
    <>
      <PageHeader title={t('audit-log.nav')} description={t('audit-log.description')} />
      <Tabs
        type="card"
        className="bk-tabs bk-tabs-wrap"
        destroyOnHidden
        activeKey={tab === 'holds' ? 'holds' : 'entries'}
        onChange={(next) => navigate('/audit-log', { search: { tab: next }, replace: true })}
        items={[
          { key: 'entries', label: t('audit-log.tab.entries'), children: <Entries /> },
          { key: 'holds', label: t('audit-log.tab.holds'), children: <Holds /> },
        ]}
      />
    </>
  );
}
