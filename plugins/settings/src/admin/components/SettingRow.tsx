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
import { controlOf, sourceOf, textOf } from '../lib/settings.ts';
import type { Draft, Setting } from '../lib/settings.ts';
import styles from './settings.module.css';

/** The main colour that the page is drawn with, as the swatch takes it. */
function colorInUse(): string {
  const found = getComputedStyle(document.documentElement).getPropertyValue('--bk-color-primary').trim();
  return /^#[0-9a-f]{6}$/i.test(found) ? found : '#000000';
}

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
    // No bounds of the box: it would change what was typed without a word. The range is written under it, and the server says no.
    case 'number':
      return (
        <InputNumber
          {...common}
          style={{ width: '100%' }}
          value={typeof draft === 'number' ? draft : null}
          onChange={onChange}
        />
      );
    case 'choices':
      return (
        <Select
          {...common}
          mode="multiple"
          style={{ width: '100%' }}
          value={Array.isArray(draft) ? [...draft] : []}
          options={setting.values.map((value) => ({ value, label: label('value', value) }))}
          onChange={onChange}
        />
      );
    case 'color':
      return (
        <Flex gap="small">
          <input
            type="color"
            className={styles.swatch}
            disabled={disabled}
            aria-label={t('settings.color.pick')}
            // With nothing typed it shows the colour that is in use, so that it does not look set to black.
            value={/^#[0-9a-f]{6}$/i.test(String(draft)) ? String(draft) : colorInUse()}
            onChange={(event) => onChange(event.target.value)}
          />
          <Input
            {...common}
            placeholder="#4f46e5"
            value={String(draft)}
            onChange={(event) => onChange(event.target.value)}
          />
        </Flex>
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
  const range =
    setting.min === undefined
      ? ''
      : setting.max === undefined
        ? t('settings.atLeast', { min: setting.min })
        : t('settings.range', { min: setting.min, max: setting.max });
  const source = sourceOf(setting);
  return (
    <section className={styles.setting} aria-label={name}>
      {failure === undefined ? null : <Refusal error={failure} />}
      <Form layout="vertical" component="div">
        <Form.Item
          label={name}
          htmlFor={id}
          {...(help === '' && range === '' && !byLine
            ? {}
            : {
                extra: (
                  <>
                    {help === '' ? null : <span className={styles.help}>{help}</span>}
                    {range === '' ? null : <span className={styles.help}>{range}</span>}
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
        {source === 'stored' ? (
          <>
            <StatusBadge tone="info">{t('settings.source.stored')}</StatusBadge>
            {manages ? (
              <Button size="small" aria-label={t('settings.reset.named', { name })} onClick={() => props.onReset(name)}>
                {t('settings.reset')}
              </Button>
            ) : null}
          </>
        ) : (
          <Typography.Text type="secondary">
            {source === 'server'
              ? t('settings.source.server', { env: setting.env ?? '' })
              : t('settings.source.default')}
          </Typography.Text>
        )}
      </Flex>
    </section>
  );
}
