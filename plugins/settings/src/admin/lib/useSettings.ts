/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/lib/useSettings.ts
 * @description The calls of the settings screen, with the client of the admin (UI-29).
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
import { useMemo } from 'react';
import { settingsApi } from './settings.ts';
import type { SettingsApi } from './settings.ts';

export function useSettingsApi(): SettingsApi {
  const client = useAdminClient();
  return useMemo(() => settingsApi(client), [client]);
}
