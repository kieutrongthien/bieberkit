/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/Pager.tsx
 * @description The way through a list that is read with a cursor: the page that is shown, the one before and the next (UI-25).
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

import { Button, Flex, Select, Typography } from 'antd';
import type { JSX } from 'react';
import type { CursorList } from '../lib/useCursorList.ts';
import { useT } from '../lib/language.tsx';
import { PAGE_SIZE_CHOICES } from '../lib/table.ts';

export function Pager<T>(props: {
  readonly list: CursorList<T>;
  /** With these a person chooses how many rows a page holds. */
  readonly pageSize?: number;
  readonly onPageSize?: (size: number) => void;
}): JSX.Element | null {
  const t = useT();
  const { list, pageSize, onPageSize } = props;
  const paged = list.hasPrevious || list.hasNext;
  // The choice of rows a page shows once there are more rows than the smallest page holds.
  const sizes =
    pageSize !== undefined && onPageSize !== undefined && (paged || list.rows.length > (PAGE_SIZE_CHOICES[0] ?? 20));
  if (!paged && !sizes) return null;
  return (
    <Flex gap="small" align="center" justify="flex-end" wrap style={{ marginTop: 16 }}>
      {sizes ? (
        <Select
          aria-label={t('table.pageSize')}
          value={pageSize}
          options={PAGE_SIZE_CHOICES.map((size) => ({ value: size, label: t('table.perPage', { size }) }))}
          onChange={onPageSize}
        />
      ) : null}
      <Button onClick={list.previous} disabled={!list.hasPrevious}>
        {t('pager.previous')}
      </Button>
      <Typography.Text type="secondary">{t('pager.page', { page: list.page })}</Typography.Text>
      <Button onClick={list.next} disabled={!list.hasNext}>
        {t('pager.next')}
      </Button>
    </Flex>
  );
}
