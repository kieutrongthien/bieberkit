/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/FilterBar.tsx
 * @description The search and the filters over a list: they apply as the person types, can be cleared, and fold away on a phone (UI-40).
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

import { Button, Drawer, Flex, Grid, Input, Select } from 'antd';
import { useEffect, useState } from 'react';
import type { JSX, ReactNode } from 'react';
import { useT } from '../lib/language.tsx';
import { Icon } from './icons.tsx';

export interface FilterChoice {
  readonly key: string;
  /** Names the filter, and stands in it while nothing is chosen. */
  readonly label: string;
  readonly value: string | undefined;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  readonly onChange: (value: string | undefined) => void;
  /** For a long list: the person types to find an option by its name. */
  readonly searchable?: boolean;
}

export interface FilterSearch {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}

/** How long after the last key a search is made. */
const PAUSE_MS = 300;

function Search(props: FilterSearch): JSX.Element {
  const { value, onChange } = props;
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  useEffect(() => {
    if (draft === value) return undefined;
    const timer = setTimeout(() => onChange(draft), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [draft, value, onChange]);
  return (
    <Input
      type="search"
      className="bk-filter-search"
      aria-label={props.label}
      placeholder={props.label}
      prefix={<Icon names={['search']} size={16} />}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onPressEnter={() => onChange(draft)}
    />
  );
}

export function FilterBar(props: {
  readonly search?: FilterSearch;
  readonly filters?: readonly FilterChoice[];
  /** What is no filter, such as the order of the list. */
  readonly extra?: ReactNode;
}): JSX.Element {
  const t = useT();
  const compact = Grid.useBreakpoint().md === false;
  const [open, setOpen] = useState(false);
  const { search, filters = [] } = props;
  const chosen = filters.filter((filter) => filter.value !== undefined).length;
  const filtered = chosen > 0 || (search !== undefined && search.value !== '');
  const clear = (): void => {
    search?.onChange('');
    for (const filter of filters) filter.onChange(undefined);
  };
  const selects = filters.map((filter) => (
    <Select
      key={filter.key}
      allowClear
      className="bk-filter-select"
      aria-label={filter.label}
      placeholder={filter.label}
      value={filter.value ?? null}
      onChange={(value: string | null | undefined) => filter.onChange(value ?? undefined)}
      options={[...filter.options]}
      {...(filter.searchable === true ? { showSearch: { optionFilterProp: 'label' } } : {})}
    />
  ));
  return (
    <Flex gap="small" wrap align="center" className="bk-filter-bar">
      {search === undefined ? null : <Search {...search} />}
      {compact && filters.length > 0 ? (
        <>
          <Button onClick={() => setOpen(true)}>
            {chosen === 0 ? t('filterbar.button') : t('filterbar.count', { count: chosen })}
          </Button>
          <Drawer open={open} title={t('filterbar.button')} placement="bottom" onClose={() => setOpen(false)}>
            <Flex vertical gap="small">
              {selects}
            </Flex>
          </Drawer>
        </>
      ) : (
        selects
      )}
      {props.extra}
      {filtered ? (
        <Button type="link" onClick={clear}>
          {t('list.filterClear')}
        </Button>
      ) : null}
    </Flex>
  );
}
