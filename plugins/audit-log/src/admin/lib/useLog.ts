/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/lib/useLog.ts
 * @description The calls of the audit log screen, with the client of the admin, and dates in the language that is on (UI-32).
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

import { useAdminClient, useLanguage } from '@bieberkit/admin-antd';
import { useMemo } from 'react';
import { logApi } from './log.ts';
import type { LogApi } from './log.ts';

export function useLogApi(): LogApi {
  const client = useAdminClient();
  return useMemo(() => logApi(client), [client]);
}

export function useTime(): (value: string) => string {
  const { locale } = useLanguage();
  return useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' });
    return (value) => (value === '' ? '' : format.format(new Date(value)));
  }, [locale]);
}
