/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/lib/useRoles.ts
 * @description What the roles screens read with: the calls of the roles, and the permissions of the project (UI-28).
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

import { useAdminClient } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { useMemo } from 'react';
import { rolesApi } from './roles.ts';
import type { Permission, RolesApi } from './roles.ts';

export function useRolesApi(): RolesApi {
  const client = useAdminClient();
  return useMemo(() => rolesApi(client), [client]);
}

export function usePermissions(): UseQueryResult<readonly Permission[]> {
  const api = useRolesApi();
  return useQuery({ queryKey: ['roles', 'permissions'], queryFn: () => api.permissions() });
}
