/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/When.tsx
 * @description An instant as how long ago it was, which keeps the exact time (UI-40).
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

import { formatDateTime } from '@bieberkit/admin-core';
import { Tooltip } from 'antd';
import type { JSX } from 'react';
import { useLanguage } from '../lib/language.tsx';
import { relativeOf } from '../lib/relative.ts';

export function When(props: { readonly at: string }): JSX.Element {
  const { locale } = useLanguage();
  const exact = Number.isNaN(Date.parse(props.at))
    ? props.at
    : formatDateTime(locale, props.at, Intl.DateTimeFormat().resolvedOptions().timeZone);
  return (
    <Tooltip title={exact}>
      <time dateTime={props.at} title={exact}>
        {relativeOf(props.at, Date.now(), locale)}
      </time>
    </Tooltip>
  );
}
