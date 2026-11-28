/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/pages/Settings.tsx
 * @description The settings at `/settings`: a tab for each group of declared settings, export, and import (UI-29, UI-35 slot 2).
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

import { Refusal, useAction, useAdminNavigate, useAdminSearch, useCan, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Empty, Skeleton, Tabs } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { ImportSettings } from '../components/ImportSettings.tsx';
import { SettingRow } from '../components/SettingRow.tsx';
import { groupsOf } from '../lib/settings.ts';
import { useSettingsApi } from '../lib/useSettings.ts';

function download(name: string, content: unknown): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export default function Settings(): JSX.Element {
  const t = useText();
  const api = useSettingsApi();
  const navigate = useAdminNavigate();
  const manages = useCan('settings.manage');
  const { tab } = useAdminSearch();
  const [importing, setImporting] = useState(false);
  const { run, busy, failure } = useAction();
  const settings = useQuery({ queryKey: ['settings', 'declared'], queryFn: () => api.list() });
  const refresh = async (): Promise<void> => {
    await settings.refetch();
  };
  if (settings.isPending) return <Skeleton active />;
  if (settings.isError) return <Refusal error={settings.error} title={t('settings.loadError')} />;
  const groups = groupsOf(settings.data);
  const nameOf = (group: string): string => {
    const key = `settings.group.${group}`;
    const found = t(key);
    return found === key ? group : found;
  };
  return (
    <>
      <div className="bk-page-actions">
        <Button
          loading={busy}
          onClick={() => void run(async () => download('settings.json', await api.exportStored()))}
        >
          {t('settings.export')}
        </Button>
        {manages ? <Button onClick={() => setImporting(true)}>{t('settings.import')}</Button> : null}
      </div>
      {failure === undefined ? null : <Refusal error={failure} />}
      {groups.length === 0 ? (
        <Empty description={t('settings.none')} />
      ) : (
        <Tabs
          type="card"
          className="bk-tabs bk-tabs-wrap"
          destroyOnHidden
          activeKey={groups.some(([group]) => group === tab) ? String(tab) : (groups[0]?.[0] ?? '')}
          onChange={(next) => navigate('/settings', { search: { tab: next }, replace: true })}
          items={groups.map(([group, list]) => ({
            key: group,
            label: nameOf(group),
            children: list.map((setting) => (
              <SettingRow
                key={`${setting.key}:${JSON.stringify(setting.value)}:${String(setting.hasValue)}`}
                setting={setting}
                manages={manages}
                saved={refresh}
              />
            )),
          }))}
        />
      )}
      {importing ? <ImportSettings onClose={() => setImporting(false)} applied={refresh} /> : null}
    </>
  );
}
