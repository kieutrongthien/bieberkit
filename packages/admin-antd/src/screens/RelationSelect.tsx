/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/screens/RelationSelect.tsx
 * @description The picker of a relation: a select that asks the target entity for its rows as the person types, with the search of the list, and shows the name of the row that is chosen (UI-11).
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

import { titleOf } from '@bieberkit/admin-core';
import type { MetaEntity, MetaField, Row } from '@bieberkit/admin-core';
import { useQueries, useQuery } from '@tanstack/react-query';
import { Input, Select } from 'antd';
import { useEffect, useState } from 'react';
import type { JSX } from 'react';
import { useClient, useMeta } from '../lib/context.ts';
import { useT } from '../lib/language.tsx';

const PAGE = 20;
const WAIT_MS = 250;

/** The value of a text after the person has stopped typing for a moment, so that each key is not a call. */
function useSettled(text: string): string {
  const [settled, setSettled] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), WAIT_MS);
    return () => clearTimeout(timer);
  }, [text]);
  return settled;
}

/** The entity that a relation points at, when the person may read its rows. */
function useTarget(field: MetaField | undefined): MetaEntity | undefined {
  const meta = useMeta();
  const target = meta.data?.entities.find((entity) => entity.name === field?.target?.entity);
  return target?.can.read === true ? target : undefined;
}

/** Names rows that a relation points at, by their ids. An id that cannot be read is its own name. */
export function useRelationNames(field: MetaField | undefined, ids: readonly string[]): (id: string) => string {
  const client = useClient();
  const target = useTarget(field);
  const read = useQueries({
    queries: (target?.operations.get === true ? ids : []).map((id) => ({
      queryKey: ['relation-one', target?.name, id],
      queryFn: () => (target === undefined ? Promise.resolve({}) : client.get(target, id)),
      staleTime: 60_000,
    })),
  });
  return (id) => {
    const row = read[ids.indexOf(id)]?.data;
    return row === undefined || target === undefined ? id : titleOf(target, row, field?.target?.title) || id;
  };
}

/**
 * Picks the row that a relation points at. The target entity comes from the metadata: when the user may not read it, or it has no list,
 * the id is typed as text, as before. The value is the id, and with `multiple` it is the ids, comma separated.
 */
export function RelationSelect(props: {
  readonly field: MetaField;
  readonly id?: string | undefined;
  readonly value?: unknown;
  readonly onChange?: ((value: unknown) => void) | undefined;
  /** The name that a screen reader gives the control, when no label points at it. */
  readonly label?: string;
  readonly placeholder?: string;
  readonly multiple?: boolean;
  readonly className?: string;
}): JSX.Element {
  const { field, id, onChange } = props;
  const client = useClient();
  const t = useT();
  const target = useTarget(field);
  const [text, setText] = useState('');
  const wanted = useSettled(text);
  const given = typeof props.value === 'string' && props.value !== '' ? props.value : undefined;
  const chosen = given === undefined ? [] : props.multiple === true ? given.split(',') : [given];
  const hint = field.target?.title;
  const searchable = (target?.searchable ?? []).length > 0;

  const options = useQuery({
    queryKey: ['relation', target?.name, wanted],
    queryFn: () => {
      if (target === undefined) return Promise.resolve({ rows: [] as readonly Row[], page: 1, pageSize: PAGE });
      return client.list(target, { pageSize: PAGE, ...(searchable && wanted !== '' ? { q: wanted } : {}) });
    },
    enabled: target?.operations.list === true,
  });
  // A row that is chosen may not be among the first of the list, so it is read on its own to be named.
  const rows = options.data?.rows ?? [];
  const others = chosen.filter((one) => !rows.some((row) => String(row['id']) === one));
  const nameOf = useRelationNames(field, others);

  if (target === undefined || !target.operations.list) {
    return (
      <Input
        {...(id === undefined ? {} : { id })}
        {...(props.label === undefined ? {} : { 'aria-label': props.label })}
        value={given ?? ''}
        onChange={(event) => onChange?.(event.target.value)}
      />
    );
  }
  const list = [
    ...others.map((one) => ({ value: one, label: nameOf(one) })),
    ...rows.map((row) => ({ value: String(row['id']), label: titleOf(target, row, hint) })),
  ];
  return (
    <Select<string | string[] | null>
      {...(id === undefined ? {} : { id })}
      {...(props.label === undefined ? {} : { 'aria-label': props.label })}
      showSearch={{ filterOption: false, onSearch: setText }}
      allowClear
      loading={options.isFetching}
      {...(props.className === undefined ? {} : { className: props.className })}
      placeholder={props.placeholder ?? t(searchable ? 'relation.search' : 'relation.pick')}
      options={list}
      {...(props.multiple === true ? { mode: 'multiple' as const, value: chosen } : { value: given ?? null })}
      onChange={(value) => onChange?.(Array.isArray(value) ? value.join(',') : (value ?? null))}
      onOpenChange={(open) => {
        if (!open) setText('');
      }}
      notFoundContent={options.isFetching ? undefined : t('relation.none')}
    />
  );
}
