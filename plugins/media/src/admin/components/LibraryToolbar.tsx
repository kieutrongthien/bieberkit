/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/LibraryToolbar.tsx
 * @description The one line above the files: the search, the filters in a box, the order and how the files are shown (UI-31, MED-06).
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

import { Icon, useText } from '@bieberkit/admin-antd';
import { Badge, Button, Flex, Input, Popover, Segmented, Select } from 'antd';
import type { JSX } from 'react';
import { KINDS, STATUSES, VISIBILITIES } from '../lib/library.ts';
import { SORTS } from '../lib/place.ts';
import type { Filters, Sort } from '../lib/place.ts';
import styles from './media.module.css';

const ANY = '';

export function LibraryToolbar(props: {
  readonly filters: Filters;
  readonly onFilters: (filters: Filters) => void;
  readonly sort: Sort;
  readonly onSort: (sort: Sort) => void;
  readonly view: 'grid' | 'list';
  readonly onView: (view: string) => void;
}): JSX.Element {
  const t = useText();
  const { filters, onFilters } = props;
  const choices = [
    { name: 'kind', label: t('media.column.kind'), values: KINDS },
    { name: 'status', label: t('media.column.status'), values: STATUSES },
    { name: 'visibility', label: t('media.column.visibility'), values: VISIBILITIES },
  ] as const;
  const on = choices.filter(({ name }) => filters[name] !== undefined).length;
  return (
    <div className={styles.toolbar}>
      <Input
        className={styles.search}
        prefix={<Icon names={['search']} size={16} />}
        aria-label={t('media.search')}
        placeholder={t('media.search')}
        value={filters.q}
        onChange={(event) => onFilters({ ...filters, q: event.target.value })}
      />
      <Popover
        trigger="click"
        placement="bottomRight"
        content={
          <Flex vertical gap="small" className={styles.filters}>
            {choices.map(({ name, label, values }) => (
              <label key={name}>
                <span>{label}</span>
                <Select<string>
                  aria-label={label}
                  value={filters[name] ?? ANY}
                  onChange={(value) => onFilters({ ...filters, [name]: value === ANY ? undefined : value })}
                  options={[
                    { value: ANY, label: t('media.filters.any') },
                    ...values.map((value) => ({ value, label: t(`media.${name}.${value}`) })),
                  ]}
                />
              </label>
            ))}
            <Button
              type="link"
              disabled={on === 0}
              onClick={() => onFilters({ q: filters.q, kind: undefined, status: undefined, visibility: undefined })}
            >
              {t('media.filters.clear')}
            </Button>
          </Flex>
        }
      >
        <Badge count={on} size="small">
          <Button>{t('media.filters')}</Button>
        </Badge>
      </Popover>
      <Select<Sort>
        className={styles.order}
        aria-label={t('media.sort')}
        value={props.sort}
        onChange={props.onSort}
        options={SORTS.map((value) => ({ value, label: t(`media.sort.${value}`) }))}
      />
      <Segmented<string>
        aria-label={t('media.view')}
        value={props.view}
        onChange={props.onView}
        options={['grid', 'list'].map((value) => ({ value, label: t(`media.view.${value}`) }))}
      />
    </div>
  );
}
