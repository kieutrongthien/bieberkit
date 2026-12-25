/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/useEntityWords.ts
 * @description The words of the entities of a project in the language of the admin: their fields, choices, moves and values (UI-39).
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

import { formatMoney } from '@bieberkit/admin-core';
import type { MetaField } from '@bieberkit/admin-core';
import { useMemo } from 'react';
import { cellText } from './cells.ts';
import { fieldLabel } from './codes.ts';
import { useCodeLabel } from './hooks.ts';
import { useLanguage, useT } from './language.tsx';

export interface EntityWords {
  /** The name of a field of the entity. */
  field(entity: string, field: Pick<MetaField, 'key' | 'kind'>): string;
  /** The name of a choice of a field, or of a move between states. */
  choice(value: string): string;
  /** A value of a field as a person reads it. */
  value(field: Pick<MetaField, 'kind'>, value: unknown): string;
}

export function useEntityWords(): EntityWords {
  const t = useT();
  const label = useCodeLabel();
  const { texts, locale } = useLanguage();
  return useMemo(() => {
    const choice = (value: string): string => label('value', value);
    const cells = {
      locale,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      yes: t('common.yes'),
      no: t('common.no'),
      money: (amount: string, currency: string): string => formatMoney(locale, amount, currency),
      choice,
    };
    return {
      field: (entity, field) => fieldLabel({ texts }, entity, field),
      choice,
      value: (field, value) => cellText(cells, field, value),
    };
  }, [t, label, texts, locale]);
}
