/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/components/PersonFilter.tsx
 * @description Finds a person by name or email, to ask for what they did (UI-32).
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

import { useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Select } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { useLogApi } from '../lib/useLog.ts';

export function PersonFilter(props: {
  readonly id?: string;
  readonly label: string;
  readonly value?: string | undefined;
  readonly onChange?: (value: string | undefined) => void;
}): JSX.Element {
  const t = useText();
  const api = useLogApi();
  const [q, setQ] = useState('');
  const [chosen, setChosen] = useState<{ readonly value: string; readonly label: string }>();
  const found = useQuery({ queryKey: ['audit-log', 'people', q], queryFn: () => api.findPeople(q) });
  const options = (found.data ?? []).map((person) => ({
    value: person.id,
    label: t('audit-log.person', { name: person.name, email: person.email }),
  }));
  // The one that is chosen keeps its name when a new search no longer finds it.
  if (chosen !== undefined && !options.some((option) => option.value === chosen.value)) options.unshift(chosen);
  return (
    <Select
      {...(props.id === undefined ? {} : { id: props.id })}
      className="bk-filter-select"
      aria-label={props.label}
      placeholder={props.label}
      allowClear
      showSearch={{ filterOption: false, onSearch: setQ }}
      loading={found.isFetching}
      value={props.value ?? null}
      options={options}
      onChange={(value: string | null | undefined) => {
        setChosen(options.find((option) => option.value === value));
        props.onChange?.(value ?? undefined);
      }}
    />
  );
}
