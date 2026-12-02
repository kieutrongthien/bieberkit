/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/components/PublicationPicker.tsx
 * @description Picks publication identities by title from the editorial list.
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

import { useAdminClient, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Alert, Pagination, Select, Space } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { listPublications, publicationsKey } from '../lib/publications.ts';
import type { Summary } from '../lib/publications.ts';

export function PublicationPicker(props: {
  readonly id?: string;
  readonly initial: readonly Summary[];
  readonly value?: string[];
  readonly onChange?: (value: string[]) => void;
}): JSX.Element {
  const client = useAdminClient();
  const text = useText();
  const [page, setPage] = useState(1);
  const [known, setKnown] = useState(props.initial);
  const { value, onChange } = props;
  const query = useQuery({
    queryKey: [...publicationsKey, page],
    queryFn: () => listPublications(client, page),
  });
  const rows = query.data?.data ?? [];
  const choices = new Map([...known, ...rows].map((item) => [item.id, item]));
  const visible = new Set([...(value ?? []), ...rows.map(({ id }) => id)]);
  const options = [...visible].map((id) => {
    const row = choices.get(id);
    const label = row === undefined ? id : text('pages.' + row.kind) + ' · ' + (row.title ?? text('pages.untitled'));
    return { value: id, label };
  });

  return (
    <Space orientation="vertical" style={{ width: '100%' }}>
      {query.error && <Alert type="error" title={query.error.message} showIcon />}
      <Select<string[]>
        {...(props.id === undefined ? {} : { id: props.id })}
        style={{ width: '100%' }}
        mode="multiple"
        maxCount={200}
        showSearch={{ optionFilterProp: 'label' }}
        loading={query.isPending}
        value={value ?? []}
        options={options}
        onChange={(ids) => {
          setKnown(ids.flatMap((id) => choices.get(id) ?? []));
          onChange?.(ids);
        }}
      />
      <Pagination
        size="small"
        current={page}
        total={query.data?.total ?? 0}
        pageSize={50}
        showSizeChanger={false}
        hideOnSinglePage
        onChange={setPage}
      />
    </Space>
  );
}
