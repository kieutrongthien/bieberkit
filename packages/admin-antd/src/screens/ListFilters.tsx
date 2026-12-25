/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/screens/ListFilters.tsx
 * @description The search and the filters of the generic list: the choices that a field offers stand in the bar, every other condition is built under "More filters" and shown as a tag that names what it holds (UI-03, UI-11).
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

import { dayFilters, filterFault, MAX_SEARCH, operatorsOf, withFilters } from '@bieberkit/admin-core';
import type { Filter, FilterOperator, MetaEntity, MetaField } from '@bieberkit/admin-core';
import { Button, Flex, Input, Select, Space, Tag } from 'antd';
import type { InputRef } from 'antd';
import type { RefSelectProps } from 'antd/es/select';
import { useRef, useState } from 'react';
import type { JSX, ReactNode } from 'react';
import { FilterBar } from '../components/FilterBar.tsx';
import type { FilterChoice } from '../components/FilterBar.tsx';
import { useT } from '../lib/language.tsx';
import { useShortcuts } from '../lib/shortcuts.ts';
import { useEntityWords } from '../lib/useEntityWords.ts';
import { RelationSelect, useRelationNames } from './RelationSelect.tsx';

/** How many fields stand in the bar. The others are under "More filters", as every field is. */
const IN_BAR = 4;

const isChoice = (field: MetaField): boolean =>
  field.kind === 'boolean' || field.kind === 'belongsTo' || field.values !== undefined;

/** The control for the value of a condition: a choice, a record or a day is picked, the rest is typed. */
function ValueInput(props: {
  readonly field: MetaField;
  readonly op: FilterOperator;
  readonly value: string;
  readonly onChange: (value: string) => void;
}): JSX.Element {
  const { field, op, value, onChange } = props;
  const t = useT();
  const words = useEntityWords();
  const label = t('list.filterValue');
  if (op === 'null' || field.kind === 'boolean')
    return (
      <Select
        aria-label={label}
        value={value === '' ? null : value}
        onChange={onChange}
        className="bk-filter-select"
        options={['true', 'false'].map((one) => ({
          value: one,
          label: words.value({ kind: 'boolean' }, one === 'true'),
        }))}
      />
    );
  if (field.kind === 'belongsTo')
    return (
      <RelationSelect
        label={label}
        field={field}
        className="bk-filter-select"
        multiple={op === 'in'}
        value={value}
        onChange={(next) => onChange(typeof next === 'string' ? next : '')}
      />
    );
  if (field.values !== undefined) {
    const options = field.values.map((choice) => ({ value: choice, label: words.choice(choice) }));
    return op === 'in' ? (
      <Select<string[]>
        mode="multiple"
        aria-label={label}
        value={value === '' ? [] : value.split(',')}
        onChange={(next) => onChange(next.join(','))}
        className="bk-filter-select"
        options={options}
      />
    ) : (
      <Select
        aria-label={label}
        value={value === '' ? null : value}
        onChange={onChange}
        className="bk-filter-select"
        options={options}
      />
    );
  }
  return (
    <Input
      aria-label={label}
      {...(field.kind === 'date' || field.kind === 'dateTime' ? { type: 'date' } : {})}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      style={{ width: 180 }}
    />
  );
}

/** A condition that is not in the bar, in words. */
function ConditionTag(props: {
  readonly entity: MetaEntity;
  readonly filter: Filter;
  readonly onClose: () => void;
}): JSX.Element {
  const { entity, filter } = props;
  const t = useT();
  const words = useEntityWords();
  const field = entity.fields.find((candidate) => candidate.key === filter.field);
  const values = filter.op === 'in' ? filter.value.split(',') : [filter.value];
  const names = useRelationNames(field, field?.kind === 'belongsTo' && filter.op !== 'null' ? values : []);
  /** The value as the list writes the same value in a cell. */
  const written = (value: string): string => {
    if (filter.op === 'null' || field?.kind === 'boolean') return words.value({ kind: 'boolean' }, value === 'true');
    if (field === undefined) return value;
    if (field.kind === 'belongsTo') return names(value);
    return field.values === undefined ? words.value(field, value) : words.choice(value);
  };
  return (
    <Tag closable onClose={props.onClose}>
      {`${field === undefined ? filter.field : words.field(entity.name, field)} ${t(`list.op.${filter.op}`)} ${values.map(written).join(', ')}`}
    </Tag>
  );
}

/** One condition at a time is built here. A condition that the API would refuse is not added, and the person is told why (UI-03). */
function ConditionForm(props: {
  readonly entity: MetaEntity;
  readonly fields: readonly MetaField[];
  readonly fieldRef: React.Ref<RefSelectProps>;
  readonly onAdd: (added: readonly Filter[]) => void;
}): JSX.Element {
  const { entity, fields, onAdd } = props;
  const t = useT();
  const words = useEntityWords();
  const [key, setKey] = useState<string | undefined>();
  const [op, setOp] = useState<FilterOperator>('eq');
  const [value, setValue] = useState('');
  const [problem, setProblem] = useState<string | undefined>();
  const field = fields.find((candidate) => candidate.key === key);
  const add = (): void => {
    if (field === undefined) return;
    const text = value.trim();
    const added = field.kind === 'dateTime' ? dayFilters(field.key, op, text) : [{ field: field.key, op, value: text }];
    const found = text === '' ? 'filter.empty' : added.map((one) => filterFault(entity, one)?.key).find(Boolean);
    setProblem(found === undefined ? undefined : t(found, { field: words.field(entity.name, field) }));
    if (found !== undefined) return;
    onAdd(added);
    setValue('');
  };
  return (
    <>
      <Flex gap="small" wrap style={{ marginTop: 8 }}>
        <Select
          ref={props.fieldRef}
          aria-label={t('list.filterField')}
          placeholder={t('list.filterField')}
          className="bk-filter-select"
          value={key ?? null}
          onChange={(next: string) => {
            setKey(next);
            setOp('eq');
            setValue('');
            setProblem(undefined);
          }}
          options={fields.map((candidate) => ({ value: candidate.key, label: words.field(entity.name, candidate) }))}
        />
        {field === undefined ? null : (
          <>
            <Select
              aria-label={t('list.filterOp')}
              className="bk-filter-select"
              value={op}
              onChange={(next: FilterOperator) => {
                setOp(next);
                setValue('');
              }}
              options={operatorsOf(field.kind)
                // "Is not this day" would be two conditions of which one must hold, and the API joins them with "and".
                .filter((candidate) => field.kind !== 'dateTime' || candidate !== 'ne')
                .map((candidate) => ({ value: candidate, label: t(`list.op.${candidate}`) }))}
            />
            <ValueInput field={field} op={op} value={value} onChange={setValue} />
            <Button onClick={add}>{t('list.filterAdd')}</Button>
          </>
        )}
      </Flex>
      {problem === undefined ? null : (
        <div role="alert" style={{ color: 'var(--ant-color-error, #cf1322)', marginTop: 8 }}>
          {problem}
        </div>
      )}
    </>
  );
}

export function ListFilters(props: {
  readonly entity: MetaEntity;
  readonly filters: readonly Filter[];
  readonly q: string;
  readonly onFilters: (filters: readonly Filter[]) => void;
  readonly onSearch: (q: string) => void;
  readonly onClear: () => void;
  readonly extra: ReactNode;
}): JSX.Element {
  const { entity, filters, q, onFilters } = props;
  const t = useT();
  const words = useEntityWords();
  const search = useRef<InputRef>(null);
  const more = useRef<HTMLDetailsElement>(null);
  const field = useRef<RefSelectProps>(null);
  const filterable = entity.fields.filter((candidate) => candidate.filterable);
  const inBar = filterable.filter(isChoice).slice(0, IN_BAR);
  const nameOf = (one: MetaField): string => words.field(entity.name, one);
  const searched = entity.fields.filter((candidate) => entity.searchable?.includes(candidate.key));

  // `/` goes to the search, and to the filters of a list that has no text to search (UI-17).
  useShortcuts((shortcut) => {
    if (shortcut !== 'search') return false;
    if (searched.length > 0) search.current?.focus();
    else if (more.current !== null) {
      more.current.open = true;
      field.current?.focus();
    }
    return true;
  });

  const without = (filter: Filter): Filter[] => filters.filter((one) => one !== filter);
  const choices = inBar.map((one): FilterChoice => {
    const set = filters.find((filter) => filter.field === one.key && filter.op === 'eq');
    const onChange = (value: string | undefined): void =>
      onFilters(
        value === undefined || value === ''
          ? filters.filter((filter) => filter !== set)
          : withFilters(filters, [{ field: one.key, op: 'eq', value }]),
      );
    const label = nameOf(one);
    return {
      key: one.key,
      label,
      value: set?.value,
      onChange,
      options:
        one.kind === 'boolean'
          ? ['true', 'false'].map((value) => ({
              value,
              label: `${label}: ${words.value({ kind: 'boolean' }, value === 'true')}`,
            }))
          : (one.values ?? []).map((value) => ({ value, label: words.choice(value) })),
      ...(one.kind === 'belongsTo'
        ? {
            control: (
              <RelationSelect
                label={label}
                placeholder={label}
                className="bk-filter-select"
                field={one}
                value={set?.value}
                onChange={(value) => onChange(typeof value === 'string' ? value : undefined)}
              />
            ),
          }
        : {}),
    };
  });
  const tags = filters.filter((filter) => filter.op !== 'eq' || !inBar.some((one) => one.key === filter.field));

  return (
    <>
      <FilterBar
        {...(searched.length === 0
          ? {}
          : {
              search: {
                label: t('list.search', { fields: searched.map(nameOf).join(', ') }),
                value: q,
                onChange: props.onSearch,
                maxLength: MAX_SEARCH,
                inputRef: search,
              },
            })}
        filters={choices}
        filtered={filters.length > 0}
        onClear={props.onClear}
        extra={<div className="bk-table-tools">{props.extra}</div>}
      />
      {filterable.length === 0 ? null : (
        <details ref={more} className="bk-technical bk-filter-more">
          <summary>{t('list.more')}</summary>
          <ConditionForm
            entity={entity}
            fields={filterable}
            fieldRef={field}
            onAdd={(added) => onFilters(withFilters(filters, added))}
          />
        </details>
      )}
      {tags.length === 0 ? null : (
        <Space wrap style={{ marginBottom: 12 }}>
          {tags.map((filter) => (
            <ConditionTag
              key={`${filter.field}.${filter.op}`}
              entity={entity}
              filter={filter}
              onClose={() => onFilters(without(filter))}
            />
          ))}
        </Space>
      )}
    </>
  );
}
