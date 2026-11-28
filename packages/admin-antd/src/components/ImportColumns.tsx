/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/ImportColumns.tsx
 * @description The second step of an import: which column of the file goes to which column of the data, and what happens to a record that exists (IO-02, IO-03).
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

import { missingColumns } from '@bieberkit/admin-core';
import type { ImportPolicy, ImportRights, ImportView } from '@bieberkit/admin-core';
import { Button, Flex, Radio, Select, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { useLanguage, useT } from '../lib/language.tsx';

const SHOWN_ROWS = 5;
const NONE = -1;

export const columnName = (rights: ImportRights, key: string, locale: string): string => {
  const label = rights.columns.find((column) => column.key === key)?.label;
  return label?.[locale] ?? label?.['en'] ?? key;
};

function Sample(props: { readonly view: ImportView }): JSX.Element {
  const t = useT();
  const { headers, sample } = props.view;
  return (
    // A table that is wider than the window scrolls here, also with the keyboard.
    <div className="bk-import-sample" role="region" aria-label={t('import.sample')} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {headers.map((header, at) => (
              // oxlint-disable-next-line react/no-array-index-key
              <th key={at} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sample.slice(0, SHOWN_ROWS).map((row, at) => (
            // oxlint-disable-next-line react/no-array-index-key
            <tr key={at}>
              {row.map((cell, column) => (
                // oxlint-disable-next-line react/no-array-index-key
                <td key={column}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ImportColumns(props: {
  readonly rights: ImportRights;
  readonly view: ImportView;
  readonly acting: boolean;
  readonly onCheck: (mapping: Readonly<Record<string, number>>, policy: ImportPolicy) => void;
  readonly onDiscard: () => void;
}): JSX.Element {
  const { rights, view } = props;
  const t = useT();
  const { locale } = useLanguage();
  const [mapping, setMapping] = useState<Readonly<Record<string, number>>>(view.mapping);
  // Leaving a record as it is changes nothing, so it is what is chosen at first where it is a choice.
  const [policy, setPolicy] = useState<ImportPolicy>(
    view.policy ?? (rights.policies.includes('skip') ? 'skip' : 'fail'),
  );
  const missing = missingColumns(rights, mapping, policy);
  const set = (key: string, at: number): void =>
    setMapping((before) => {
      // A column of the file goes to one column of the data.
      const kept = Object.entries(before).filter(([name, taken]) => name !== key && taken !== at);
      return Object.fromEntries(at === NONE ? kept : [...kept, [key, at]]);
    });
  return (
    <Flex vertical gap={16}>
      <Typography.Text>{t('import.file', { name: view.filename, count: view.rows })}</Typography.Text>
      <Sample view={view} />
      <div className="bk-import-map">
        {rights.columns.map((column) => {
          const name = columnName(rights, column.key, locale);
          return (
            <div className="bk-import-map-row" key={column.key}>
              <span>
                {name}
                {column.required ? <Typography.Text type="secondary"> ({t('import.required')})</Typography.Text> : null}
              </span>
              <Select<number>
                aria-label={`${t('import.source')}: ${name}`}
                value={mapping[column.key] ?? NONE}
                onChange={(at) => set(column.key, at)}
                options={[
                  { value: NONE, label: t('import.skipColumn') },
                  ...view.headers.map((header, at) => ({ value: at, label: header })),
                ]}
              />
            </div>
          );
        })}
      </div>
      {rights.key === undefined || rights.policies.length < 2 ? null : (
        <fieldset className="bk-export-choice">
          <legend>{t('import.policy', { key: columnName(rights, rights.key, locale) })}</legend>
          <Radio.Group
            name="bk-import-policy"
            value={policy}
            onChange={(event) =>
              setPolicy(rights.policies.find((candidate) => candidate === event.target.value) ?? 'fail')
            }
          >
            <Flex vertical gap={4}>
              {rights.policies.map((value) => (
                <Radio key={value} value={value}>
                  {t(`import.policy.${value}`)}
                </Radio>
              ))}
            </Flex>
          </Radio.Group>
        </fieldset>
      )}
      {missing.length === 0 ? null : (
        <Typography.Text type="secondary">
          {t('import.missing', { names: missing.map((key) => columnName(rights, key, locale)).join(', ') })}
        </Typography.Text>
      )}
      <Flex gap={8} justify="space-between" wrap>
        <Button onClick={props.onDiscard}>{t('import.discard')}</Button>
        <Button
          type="primary"
          disabled={missing.length > 0}
          loading={props.acting}
          onClick={() => props.onCheck(mapping, policy)}
        >
          {t('import.check')}
        </Button>
      </Flex>
    </Flex>
  );
}
