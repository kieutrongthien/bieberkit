/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/pages/Settings.tsx
 * @description The settings of the application: every group on one page, saved together, with export and import (UI-29, UI-40).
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

import {
  EmptyState,
  PageHeader,
  Refusal,
  SaveBar,
  Technical,
  useAction,
  useAdminNavigate,
  useAdminSearch,
  useCan,
  useConfirm,
  useLanguage,
  useRefreshLook,
  useText,
} from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Input, Skeleton } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { GroupNav } from '../components/GroupNav.tsx';
import type { GroupEntry } from '../components/GroupNav.tsx';
import { ImportSettings } from '../components/ImportSettings.tsx';
import { SettingRow } from '../components/SettingRow.tsx';
import styles from '../components/settings.module.css';
import { draftOf, findSettings, groupsOf, pendingOf, textOf } from '../lib/settings.ts';
import type { Draft, Setting } from '../lib/settings.ts';
import { useSettingsApi } from '../lib/useSettings.ts';

function download(name: string, content: unknown): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

const without = <V,>(map: ReadonlyMap<string, V>, key: string): ReadonlyMap<string, V> =>
  new Map([...map].filter(([other]) => other !== key));

/** The settings that the admin looks by, which show as soon as they are saved. */
const isLook = (key: string): boolean => key.startsWith('settings.site.');

export default function Settings(): JSX.Element {
  const t = useText();
  const { locale } = useLanguage();
  const api = useSettingsApi();
  const manages = useCan('settings.manage');
  const confirm = useConfirm();
  const refreshLook = useRefreshLook();
  const { tab } = useAdminSearch();
  const [importing, setImporting] = useState(false);
  const [drafts, setDrafts] = useState<ReadonlyMap<string, Draft>>(new Map());
  const [refused, setRefused] = useState<ReadonlyMap<string, unknown>>(new Map());
  const [unreadable, setUnreadable] = useState<ReadonlySet<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const navigate = useAdminNavigate();
  const { run, busy, failure } = useAction();
  const settings = useQuery({ queryKey: ['settings', 'declared'], queryFn: () => api.list() });
  const refresh = async (): Promise<void> => {
    await settings.refetch();
  };
  const header = (
    <PageHeader
      title={t('settings.nav')}
      description={t('settings.description')}
      actions={
        <>
          <Button
            loading={busy}
            onClick={() => void run(async () => download('settings.json', await api.exportStored()))}
          >
            {t('settings.export')}
          </Button>
          {manages ? <Button onClick={() => setImporting(true)}>{t('settings.import')}</Button> : null}
        </>
      }
    />
  );
  if (settings.isPending)
    return (
      <>
        {header}
        <Skeleton active paragraph={{ rows: 8 }} />
      </>
    );
  if (settings.isError)
    return (
      <>
        {header}
        <Refusal error={settings.error} title={t('settings.loadError')} />
        <Button onClick={() => void refresh()}>{t('settings.retry')}</Button>
      </>
    );
  const all = settings.data;
  const pending = pendingOf(all, drafts);
  const nameOf = (group: string): string => {
    const key = `settings.group.${group}`;
    const found = t(key);
    return found === key ? group : found;
  };
  const helpOf = (group: string): string | undefined => {
    const key = `settings.group.${group}.help`;
    const found = t(key);
    return found === key ? undefined : found;
  };
  const edit = (key: string, draft: Draft): void => {
    setDrafts((held) => new Map(held).set(key, draft));
    setRefused((held) => without(held, key));
    setUnreadable((held) => new Set([...held].filter((other) => other !== key)));
  };
  const discard = (): void => {
    setDrafts(new Map());
    setRefused(new Map());
    setUnreadable(new Set());
  };
  // One call for each setting: one that is refused keeps its reason and what was typed, and the others are saved.
  const save = async (): Promise<void> => {
    setSaving(true);
    const failed = new Map<string, unknown>();
    const saved: string[] = [];
    for (const { key, value } of pending.changes) {
      try {
        await api.save(key, value);
        saved.push(key);
      } catch (error) {
        failed.set(key, error);
      }
    }
    await refresh();
    if (saved.some(isLook)) await refreshLook();
    setDrafts((held) => new Map([...held].filter(([key]) => !saved.includes(key))));
    setRefused(failed);
    setUnreadable(new Set(pending.bad));
    setSaving(false);
    if (failed.size === 0 && pending.bad.length === 0) await run(async () => undefined, t('settings.saved'));
  };
  const reset = async (setting: Setting, name: string): Promise<void> => {
    const asked = { title: t('settings.reset.ask', { name }), text: t('settings.reset.text') };
    if (!(await confirm({ ...asked, confirm: t('settings.reset') }))) return;
    const done = await run(async () => {
      await api.reset(setting.key);
      await refresh();
      if (isLook(setting.key)) await refreshLook();
    }, t('settings.reset.done'));
    if (done) setDrafts((held) => without(held, setting.key));
  };
  const groups = groupsOf(all);
  // A link such as `?tab=security` opens its group. Without one, or with one that nobody declares, the first is open.
  const chosen = groups.some(([group]) => group === tab) ? tab : groups[0]?.[0];
  const searching = search.trim() !== '';
  const shown = searching ? groupsOf(findSettings(all, search, locale)) : groups.filter(([group]) => group === chosen);
  const waitingIn = (list: readonly Setting[]): Pick<GroupEntry, 'waiting'> => {
    if (list.some((setting) => refused.has(setting.key) || unreadable.has(setting.key))) return { waiting: 'refused' };
    const changed = pending.changes.some(({ key }) => list.some((setting) => setting.key === key));
    return changed ? { waiting: 'unsaved' } : {};
  };
  const choose = (group: string): void => {
    setSearch('');
    navigate('/settings', { search: { tab: group }, replace: true });
  };
  return (
    <>
      {header}
      {failure === undefined ? null : <Refusal error={failure} />}
      {refused.size === 0 ? null : (
        <Alert type="error" showIcon title={t('settings.notSaved', { count: refused.size })} />
      )}
      {groups.length === 0 ? <EmptyState title={t('settings.none')} /> : null}
      <div className={styles.layout}>
        <div className={styles.side}>
          <Input.Search
            allowClear
            aria-label={t('settings.search')}
            placeholder={t('settings.search')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <GroupNav
            groups={groups.map(([group, list]) => ({ id: group, name: nameOf(group), ...waitingIn(list) }))}
            chosen={searching ? undefined : chosen}
            onChoose={choose}
          />
        </div>
        <div className={styles.content}>
          {searching && shown.length === 0 ? <EmptyState title={t('settings.noMatch')} /> : null}
          {shown.map(([group, list]) => {
            const help = helpOf(group);
            return (
              <section key={group} aria-label={nameOf(group)} data-group={group}>
                <h2 className={styles.title}>{nameOf(group)}</h2>
                {help === undefined || searching ? null : <p className={styles.intro}>{help}</p>}
                {list.map((setting) => (
                  <SettingRow
                    key={setting.key}
                    setting={setting}
                    draft={drafts.get(setting.key) ?? draftOf(setting)}
                    manages={manages}
                    bad={unreadable.has(setting.key)}
                    failure={refused.get(setting.key)}
                    onChange={(draft) => edit(setting.key, draft)}
                    onReset={(name) => void reset(setting, name)}
                  />
                ))}
                <Technical
                  items={list.map((setting) => ({
                    label: textOf(setting.label, locale, setting.key),
                    value: setting.key,
                  }))}
                />
              </section>
            );
          })}
        </div>
      </div>
      <SaveBar
        // Each group is a query of this address, and what is typed in one stays while another is open.
        keepsQuery
        dirty={pending.changes.length > 0 || pending.bad.length > 0}
        busy={saving}
        onSave={() => void save()}
        onDiscard={discard}
      />
      {importing ? (
        <ImportSettings
          settings={all}
          onClose={() => setImporting(false)}
          applied={async () => {
            await refresh();
            await refreshLook();
            discard();
          }}
        />
      ) : null}
    </>
  );
}
