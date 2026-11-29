/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/pages/System.tsx
 * @description What the server runs on, for a person who holds settings.system: the application, whether each service answers, the plugins, the variables without their secrets, and a test of the mail (UI-29, CFG-05).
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
  DataList,
  EmptyState,
  PageHeader,
  Refusal,
  StatusBadge,
  useAction,
  useAdminClient,
  useCodeLabel,
  useText,
  When,
} from '@bieberkit/admin-antd';
import type { StatusTone } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Descriptions, Input, Skeleton } from 'antd';
import { useMemo, useState } from 'react';
import type { JSX } from 'react';
import { findVariables, systemApi } from '../lib/system.ts';
import type { InstalledPlugin, Service, TestMail, Variable } from '../lib/system.ts';
import styles from '../components/settings.module.css';

const APPLICATION = ['name', 'version', 'environment', 'url', 'adminUrl', 'node', 'roles', 'startedAt'];
const TONES: Readonly<Record<string, StatusTone>> = { ok: 'success', down: 'danger', unchecked: 'neutral' };

export default function System(): JSX.Element {
  const t = useText();
  const label = useCodeLabel();
  const client = useAdminClient();
  const api = useMemo(() => systemApi(client), [client]);
  const report = useQuery({ queryKey: ['settings', 'system'], queryFn: () => api.report() });
  const { run, busy, failure } = useAction();
  const [mail, setMail] = useState<TestMail>();
  const [search, setSearch] = useState('');
  const header = (
    <PageHeader
      title={t('settings.system.nav')}
      description={t('settings.system.description')}
      actions={
        <>
          <Button loading={report.isFetching} onClick={() => void report.refetch()}>
            {t('settings.system.again')}
          </Button>
          <Button loading={busy} onClick={() => void run(async () => setMail(await api.testMail()))}>
            {t('settings.system.testMail')}
          </Button>
        </>
      }
    />
  );
  if (report.isPending) {
    return (
      <>
        {header}
        <Skeleton active paragraph={{ rows: 8 }} />
      </>
    );
  }
  if (report.isError) {
    return (
      <>
        {header}
        <Refusal error={report.error} title={t('settings.system.loadError')} />
      </>
    );
  }
  const { application, services, plugins, variables } = report.data;
  const found = findVariables(variables, search);
  // Each part has the width of the page: its table would not fit beside an introduction.
  const part = (name: string, help: string | undefined, children: JSX.Element): JSX.Element => (
    <section className={styles.panel} aria-label={t(name)}>
      <h2 className={styles.title}>{t(name)}</h2>
      {help === undefined ? null : <p className={styles.intro}>{t(help)}</p>}
      {children}
    </section>
  );
  return (
    <>
      {header}
      {failure === undefined ? null : <Refusal error={failure} />}
      {mail === undefined ? null : (
        <Alert
          className={styles.notice}
          type={mail.sent ? 'success' : 'error'}
          showIcon
          closable={{ onClose: () => setMail(undefined) }}
          title={t(mail.sent ? 'settings.system.mailSent' : 'settings.system.mailFailed', { to: mail.to })}
          {...(mail.problem === undefined ? {} : { description: mail.problem })}
        />
      )}
      <div className={styles.content}>
        {part(
          'settings.system.application',
          undefined,
          <Descriptions
            column={1}
            size="small"
            items={APPLICATION.filter((name) => (application[name] ?? '') !== '').map((name) => ({
              key: name,
              label: t(`settings.system.application.${name}`),
              children: name === 'startedAt' ? <When at={application[name] ?? ''} /> : <span>{application[name]}</span>,
            }))}
          />,
        )}
        {part(
          'settings.system.services',
          'settings.system.services.help',
          <DataList<Service>
            label={t('settings.system.services')}
            rows={services}
            rowKey={(service) => service.name}
            empty={t('settings.system.none')}
            columns={[
              {
                key: 'name',
                title: t('settings.system.service'),
                render: (item) => t(`settings.system.service.${item.name}`),
              },
              { key: 'driver', title: t('settings.system.driver'), render: (item) => item.driver },
              {
                key: 'status',
                title: t('settings.system.state'),
                render: (item) => (
                  <>
                    <StatusBadge tone={TONES[item.status] ?? 'neutral'}>
                      {t(`settings.system.state.${item.status}`)}
                    </StatusBadge>
                    {item.problem === undefined ? null : <div className={styles.cell}>{item.problem}</div>}
                  </>
                ),
              },
            ]}
          />,
        )}
        {part(
          'settings.system.plugins',
          'settings.system.plugins.help',
          <DataList<InstalledPlugin>
            label={t('settings.system.plugins')}
            rows={plugins}
            rowKey={(plugin) => plugin.name}
            empty={t('settings.system.none')}
            columns={[
              { key: 'name', title: t('settings.system.plugin'), render: (item) => <code>{item.name}</code> },
              { key: 'version', title: t('settings.system.version'), render: (item) => item.version },
              {
                key: 'permissions',
                title: t('settings.system.permissions'),
                render: (item) => (
                  <div className={styles.cell}>
                    {item.permissions.map((permission) => label('permission', permission)).join(', ') || '—'}
                  </div>
                ),
              },
            ]}
          />,
        )}
        {part(
          'settings.system.variables',
          'settings.system.variables.help',
          <>
            <Input.Search
              allowClear
              className={styles.search}
              aria-label={t('settings.system.search')}
              placeholder={t('settings.system.search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {found.length === 0 ? (
              <EmptyState title={t('settings.system.noMatch')} />
            ) : (
              <DataList<Variable>
                label={t('settings.system.variables')}
                rows={found}
                rowKey={(item) => item.key}
                empty={t('settings.system.none')}
                columns={[
                  {
                    key: 'key',
                    title: t('settings.system.variable'),
                    render: (item) => (
                      <div className={styles.cell}>
                        <code className={styles.variable}>{item.key}</code>
                        <span className={styles.help}>{item.description}</span>
                      </div>
                    ),
                  },
                  {
                    key: 'value',
                    title: t('settings.system.value'),
                    render: (item) => {
                      if (item.secret || !item.set) {
                        return (
                          <>
                            <StatusBadge tone={item.set ? 'info' : 'neutral'}>
                              {t(item.set ? 'settings.system.set' : 'settings.system.unset')}
                            </StatusBadge>
                            {item.secret ? <span className={styles.help}>{t('settings.system.secret')}</span> : null}
                          </>
                        );
                      }
                      return (
                        <div className={styles.cell}>
                          <code className={styles.variable}>{item.value}</code>
                        </div>
                      );
                    },
                  },
                ]}
              />
            )}
          </>,
        )}
      </div>
    </>
  );
}
