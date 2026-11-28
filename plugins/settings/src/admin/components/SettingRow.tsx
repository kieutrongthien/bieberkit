/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/components/SettingRow.tsx
 * @description One setting on the page of settings: its name, its control, whether its default was changed and the way back to it (UI-29, UI-40).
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

import { Refusal, StatusBadge, useCodeLabel, useLanguage, useText } from '@bieberkit/admin-antd';
import { Button, Flex, Form, Input, InputNumber, Select, Switch, Typography } from 'antd';
import type { JSX } from 'react';
import { controlOf, textOf } from '../lib/settings.ts';
import type { Draft, Setting } from '../lib/settings.ts';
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
  const label = useCodeLabel();
  const common = { id, disabled };
  switch (controlOf(setting)) {
    case 'boolean':
      return <Switch {...common} checked={draft === true} onChange={onChange} />;
    case 'enum':
      return (
        <Select
          {...common}
          value={String(draft)}
          options={setting.values.map((value) => ({ value, label: label('value', value) }))}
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

const settingId = (key: string): string => `bk-setting-${key.replaceAll('.', '-')}`;

export function SettingRow(props: {
  readonly setting: Setting;
  readonly draft: Draft;
  readonly manages: boolean;
  /** The text is not the JSON that is wanted. */
  readonly bad: boolean;
  /** What the save of this setting threw. */
  readonly failure: unknown;
  readonly onChange: (draft: Draft) => void;
  readonly onReset: (name: string) => void;
}): JSX.Element {
  const { setting, manages, bad, failure } = props;
  const t = useText();
  const { locale } = useLanguage();
  const id = settingId(setting.key);
  const name = textOf(setting.label, locale, setting.key);
  const help = textOf(setting.description, locale, '');
  const byLine = controlOf(setting) === 'lines';
  return (
    <section className={styles.setting} aria-label={name}>
      {failure === undefined ? null : <Refusal error={failure} />}
      <Form layout="vertical" component="div">
        <Form.Item
          label={name}
          htmlFor={id}
          {...(help === '' && !byLine
            ? {}
            : {
                extra: (
                  <>
                    {help === '' ? null : <span className={styles.help}>{help}</span>}
                    {byLine ? <span className={styles.help}>{t('settings.onePerLine')}</span> : null}
                  </>
                ),
              })}
          {...(bad ? { validateStatus: 'error' as const, help: t('settings.badJson') } : {})}
        >
          <SettingControl id={id} setting={setting} draft={props.draft} disabled={!manages} onChange={props.onChange} />
        </Form.Item>
      </Form>
      <Flex gap="small" wrap align="center">
        <Typography.Text type="secondary">
          {t(setting.scope === 'tenant' ? 'settings.scope.tenant' : 'settings.scope.global')}
        </Typography.Text>
        {setting.hasValue ? (
          <>
            <StatusBadge tone="info">{t('settings.changed')}</StatusBadge>
            {manages ? (
              <Button size="small" aria-label={t('settings.reset.named', { name })} onClick={() => props.onReset(name)}>
                {t('settings.reset')}
              </Button>
            ) : null}
          </>
        ) : null}
      </Flex>
    </section>
  );
}
