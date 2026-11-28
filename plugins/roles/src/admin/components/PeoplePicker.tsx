/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/components/PeoplePicker.tsx
 * @description Choosing people by name or email, for a person who may read them; otherwise their ids are typed (UI-28).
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

import { useCan, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Select } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import type { PersonRef } from '../lib/roles.ts';
import { useRolesApi } from '../lib/useRoles.ts';

export function PeoplePicker(props: {
  readonly id?: string;
  readonly value?: string[];
  readonly onChange?: (value: string[]) => void;
  readonly onFound: (people: readonly PersonRef[]) => void;
}): JSX.Element {
  const t = useText();
  const api = useRolesApi();
  const searches = useCan('users.read');
  const [q, setQ] = useState('');
  const found = useQuery({
    queryKey: ['roles', 'people', q],
    queryFn: async () => {
      const people = await api.findPeople(q);
      props.onFound(people);
      return people;
    },
    enabled: searches,
  });
  const common = {
    ...(props.id === undefined ? {} : { id: props.id }),
    value: props.value ?? [],
    onChange: (value: string[]) => props.onChange?.(value),
  };
  if (!searches) return <Select {...common} mode="tags" open={false} placeholder={t('roles.give.ids')} />;
  return (
    <Select
      {...common}
      mode="multiple"
      showSearch={{ filterOption: false, onSearch: setQ }}
      loading={found.isFetching}
      placeholder={t('roles.give.search')}
      options={(found.data ?? []).map((person) => ({ value: person.id, label: `${person.name} (${person.email})` }))}
    />
  );
}
