/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/pages/Users.tsx
 * @description The users screens at `/users`: the list, or the person that the address names with `?user=` (UI-27, UI-35 slot 2).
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

import { useAdminSearch } from '@bieberkit/admin-antd';
import type { JSX } from 'react';
import { PeopleList } from './PeopleList.tsx';
import { PersonDetail } from './PersonDetail.tsx';

export default function Users(): JSX.Element {
  const { user } = useAdminSearch();
  return user === undefined ? <PeopleList /> : <PersonDetail key={user} id={user} />;
}
