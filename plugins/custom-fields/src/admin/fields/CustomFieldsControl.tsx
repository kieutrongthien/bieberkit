/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/admin/fields/CustomFieldsControl.tsx
 * @description The control of the widget custom-fields: one input for each active definition of the entity, and the keys of an archived one as read-only text (CF-07).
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

import { useAdminClient, useLanguage, useText } from '@bieberkit/admin-antd';
import type { FieldProps } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Alert, Input, InputNumber, Select, Skeleton, Space, Switch, Typography } from 'antd';
import type { JSX } from 'react';
import { keptKeys, labelOf, readDefinitions, shown, valuesOf, withValue } from '../lib/rules.ts';
import type { DefinitionRow } from '../lib/rules.ts';

const DEFINITIONS = '/api/v1/custom-fields/definitions';

function Input1({
  definition,
  value,
  id,
  name,
  onChange,
}: {
  readonly definition: DefinitionRow;
  readonly value: unknown;
  readonly id: string;
  readonly name: string;
  readonly onChange: (next: unknown) => void;
}): JSX.Element {
  switch (definition.type) {
    case 'number':
      return (
        <InputNumber
          id={id}
          aria-label={name}
          style={{ width: '100%' }}
          value={typeof value === 'number' ? value : null}
          onChange={(next) => onChange(next)}
        />
      );
    case 'boolean':
      return <Switch id={id} aria-label={name} checked={value === true} onChange={(next) => onChange(next)} />;
    case 'date':
      return (
        <Input
          id={id}
          aria-label={name}
          type="date"
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value)}
        />
      );
    case 'select':
      return (
        <Select
          id={id}
          aria-label={name}
          allowClear
          style={{ width: '100%' }}
          value={typeof value === 'string' ? value : undefined}
          options={definition.options.map((option) => ({ value: option, label: option }))}
          onChange={(next: string | undefined) => onChange(next)}
        />
      );
    default:
      return (
        <Input
          id={id}
          aria-label={name}
          maxLength={4000}
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value)}
        />
      );
  }
}

/**
 * The value is the object of the record. An update replaces it, so a change keeps every key that it does not touch, and the keys of an
 * archived definition go back as they were read. The server checks what is sent against the definitions again.
 */
export function CustomFieldsControl(props: FieldProps): JSX.Element | null {
  const { entity, onChange } = props;
  const client = useAdminClient();
  const text = useText();
  const { locale } = useLanguage();
  const definitions = useQuery({
    queryKey: ['custom-fields', 'definitions', entity],
    queryFn: async () =>
      readDefinitions(await client.request('GET', `${DEFINITIONS}?entity=${encodeURIComponent(entity ?? '')}`)),
    enabled: entity !== undefined,
    retry: false,
  });
  // A form that is new has no object, and a field that is not sent is not checked by the server (CF-03): the control gives it the object
  // that is empty, so that the keys that are required are asked for even when nothing is typed.
  const { value, onChange: change } = props;
  useEffect(() => {
    if (value === undefined) change?.({});
  }, [value, change]);
  if (entity === undefined) return null;
  if (definitions.isPending) return <Skeleton active paragraph={{ rows: 2 }} title={false} />;
  if (definitions.isError) return <Alert type="warning" showIcon title={text('custom-fields.control.failed')} />;
  const values = valuesOf(props.value);
  const active = definitions.data.filter((definition) => !definition.archived);
  const kept = keptKeys(values, active);
  if (active.length === 0 && kept.length === 0)
    return <Typography.Text type="secondary">{text('custom-fields.control.none')}</Typography.Text>;
  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      {[...active]
        .toSorted((a, b) => a.position - b.position)
        .map((definition) => {
          const name = labelOf(definition, locale);
          const id = `${props.id ?? 'custom-fields'}-${definition.key}`;
          return (
            <div key={definition.key}>
              <label htmlFor={id} style={{ display: 'block', marginBottom: 4 }}>
                {definition.required ? `${name} *` : name}
              </label>
              <Input1
                definition={definition}
                value={values[definition.key]}
                id={id}
                name={name}
                onChange={(next) => onChange?.(withValue(values, definition.key, next))}
              />
            </div>
          );
        })}
      {kept.map((key) => (
        <Typography.Text key={key} type="secondary">
          {text('custom-fields.control.kept', { key, value: shown(values[key]) })}
        </Typography.Text>
      ))}
    </Space>
  );
}
