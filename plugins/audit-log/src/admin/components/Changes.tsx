/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/components/Changes.tsx
 * @description What an entry changed, as a table of before and after and a list of facts in words (UI-32, UI-39).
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

import { useCodeLabel, useLanguage, useMeta, useText } from '@bieberkit/admin-antd';
import { formatDateTime } from '@bieberkit/admin-core';
import type { MetaEntity } from '@bieberkit/admin-core';
import { Typography } from 'antd';
import type { JSX } from 'react';
import type { LogEntry } from '../lib/log.ts';
import { changesOf } from '../lib/sentence.ts';
import { useWords } from '../lib/useSentence.ts';

/** The facts that have words of their own. Another one is said as the words of its name. */
const FIELDS: ReadonlySet<string> = new Set(
  'value fields added removed reason count category channels size permissions invite provider role queued format rows filters definition policy created updated skipped failed ip filename name title widths via link missing phase kept before transition input resent entity expiresAt requireMfa ipRestricted system'.split(
    ' ',
  ),
);

const CHANNELS: ReadonlySet<string> = new Set(['in-app', 'mail']);

const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

export function Changes(props: { readonly entry: LogEntry }): JSX.Element | null {
  const { entry } = props;
  const t = useText();
  const { locale } = useLanguage();
  const label = useCodeLabel();
  const words = useWords();
  const entities = useMeta()?.entities;
  const entity: MetaEntity | undefined = entities?.find((candidate) => candidate.name === entry.entity);
  const { compared, facts } = changesOf(entry.data);
  if (compared.length === 0 && facts.length === 0) return null;
  const nameOf = (field: string): string => (FIELDS.has(field) ? t(`audit-log.field.${field}`) : label('value', field));
  /** One item of a list, in words where it is a code: a field of the entity, a permission of a role or a kind of record. */
  const itemOf = (field: string, item: unknown): string => {
    if (typeof item !== 'string') return typeof item === 'number' ? String(item) : JSON.stringify(item);
    if (field === 'fields') {
      const found = entity?.fields.find((candidate) => candidate.key === item);
      return found === undefined ? label('value', item) : label('value', found.key);
    }
    if (field === 'permissions' || field === 'missing') return label('permission', item);
    if ((field === 'added' || field === 'removed') && entry.action.startsWith('auth.role.'))
      return label('permission', item);
    if (field === 'entity' || field === 'definition') return words.kind(item);
    if (field === 'channels' && CHANNELS.has(item)) return t(`audit-log.channel.${item}`);
    return INSTANT.test(item) ? formatDateTime(locale, item, Intl.DateTimeFormat().resolvedOptions().timeZone) : item;
  };
  const textOf = (field: string, value: unknown): string => {
    if (value === null || value === undefined || value === '') return t('audit-log.empty');
    if (typeof value === 'boolean') return t(value ? 'audit-log.yes' : 'audit-log.no');
    if (Array.isArray(value)) return value.map((item) => itemOf(field, item)).join(', ');
    return typeof value === 'object' ? JSON.stringify(value) : itemOf(field, value);
  };
  return (
    <section>
      <Typography.Title level={2} className="bk-section-heading">
        {t('audit-log.changes')}
      </Typography.Title>
      {compared.length === 0 ? null : (
        <div className="bk-compare" role="region" aria-label={t('audit-log.changes')} tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th scope="col">{t('audit-log.compare.what')}</th>
                <th scope="col">{t('audit-log.compare.before')}</th>
                <th scope="col">{t('audit-log.compare.after')}</th>
              </tr>
            </thead>
            <tbody>
              {compared.map((row) => (
                <tr key={row.field}>
                  <th scope="row">{nameOf(row.field)}</th>
                  <td>{textOf(row.field, row.before)}</td>
                  <td>{textOf(row.field, row.after)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {facts.length === 0 ? null : (
        <dl className="bk-facts">
          {facts.map((fact) => (
            <div key={fact.field}>
              <dt>{nameOf(fact.field)}</dt>
              <dd>{textOf(fact.field, fact.value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
