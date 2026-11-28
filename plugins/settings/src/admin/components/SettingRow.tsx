/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/components/SettingRow.tsx
 * @description One setting: its name and help, a control for its type, saving it, and going back to the default (UI-29, SET-02, SET-03, SET-06).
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

import { Refusal, useAction, useLanguage, useText } from '@bieberkit/admin-antd';
import { Button, Flex, Form, Input, InputNumber, Popconfirm, Select, Switch, Tag, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { controlOf, draftOf, textOf, valueOf } from '../lib/settings.ts';
import type { Draft, Setting } from '../lib/settings.ts';
import { useSettingsApi } from '../lib/useSettings.ts';
import styles from './settings.module.css';

function SettingControl(props: {
  readonly id: string;
  readonly setting: Setting;
  readonly draft: Draft;
  readonly disabled: boolean;
  readonly onChange: (draft: Draft) => void;
}): JSX.Element {
  const { id, setting, draft, disabled, onChange } = props;
  const t = useText();
  const common = { id, disabled };
  switch (controlOf(setting)) {
    case 'boolean':
      return <Switch {...common} checked={draft === true} onChange={onChange} />;
    case 'enum':
      return (
        <Select
          {...common}
          value={String(draft)}
          options={setting.values.map((value) => ({ value, label: value }))}
          onChange={onChange}
        />
      );
    case 'number':
      return (
        <InputNumber
          {...common}
          style={{ width: '100%' }}
          value={typeof draft === 'number' ? draft : null}
          onChange={onChange}
        />
      );
    case 'secret':
      return (
        <Input.Password
          {...common}
          autoComplete="new-password"
          placeholder={t(setting.hasValue ? 'settings.secret.stored' : 'settings.secret.none')}
          value={String(draft)}
          onChange={(event) => onChange(event.target.value)}
        />
      );
    case 'lines':
    case 'json':
      return (
        <Input.TextArea
          {...common}
          autoSize={{ minRows: 3, maxRows: 12 }}
          value={String(draft)}
          onChange={(event) => onChange(event.target.value)}
        />
      );
    default:
      return <Input {...common} value={String(draft)} onChange={(event) => onChange(event.target.value)} />;
  }
}

export function SettingRow(props: {
  readonly setting: Setting;
  readonly manages: boolean;
  readonly saved: () => Promise<void>;
}): JSX.Element {
  const { setting, manages, saved } = props;
  const t = useText();
  const { locale } = useLanguage();
  const api = useSettingsApi();
  const { run, busy, failure, clear } = useAction();
  const [draft, setDraft] = useState<Draft>(() => draftOf(setting));
  const [bad, setBad] = useState(false);
  const id = `bk-setting-${setting.key.replaceAll('.', '-')}`;
  const label = textOf(setting.label, locale, setting.key);
  const help = textOf(setting.description, locale, '');
  const control = controlOf(setting);
  const changed = draft !== draftOf(setting) && draft !== null;
  const save = (): void => {
    let value: unknown;
    try {
      value = valueOf(setting, draft);
    } catch {
      setBad(true);
      return;
    }
    void run(async () => {
      await api.save(setting.key, value);
      await saved();
    }, t('settings.saved'));
  };
  const reset = (): void => {
    void run(async () => {
      await api.reset(setting.key);
      await saved();
    }, t('settings.reset.done'));
  };
  return (
    <section className={styles.setting} aria-label={label}>
      {failure === undefined ? null : <Refusal error={failure} />}
      <Form layout="vertical" component="div">
        <Form.Item
          label={label}
          htmlFor={id}
          extra={
            <>
              {help === '' ? null : <span className={styles.help}>{help}</span>}
              {control === 'lines' ? <span className={styles.help}>{t('settings.onePerLine')}</span> : null}
              <Typography.Text type="secondary" className={styles.key}>
                {setting.key}
              </Typography.Text>
            </>
          }
          {...(bad ? { validateStatus: 'error' as const, help: t('settings.badJson') } : {})}
        >
          <SettingControl
            id={id}
            setting={setting}
            draft={draft}
            disabled={!manages}
            onChange={(next) => {
              setBad(false);
              clear();
              setDraft(next);
            }}
          />
        </Form.Item>
      </Form>
      <Flex gap="small" wrap align="center">
        <Tag>{t(setting.scope === 'tenant' ? 'settings.scope.tenant' : 'settings.scope.global')}</Tag>
        <Tag>{t(setting.hasValue ? 'settings.changed' : 'settings.default')}</Tag>
        {manages ? (
          <>
            <Button
              type="primary"
              size="small"
              loading={busy}
              disabled={!changed}
              aria-label={t('settings.save.named', { name: label })}
              onClick={save}
            >
              {t('settings.save')}
            </Button>
            {setting.hasValue ? (
              <Popconfirm title={t('settings.reset.ask')} onConfirm={reset}>
                <Button size="small" aria-label={t('settings.reset.named', { name: label })}>
                  {t('settings.reset')}
                </Button>
              </Popconfirm>
            ) : null}
          </>
        ) : null}
      </Flex>
    </section>
  );
}
