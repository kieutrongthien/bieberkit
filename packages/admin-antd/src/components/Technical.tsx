/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/Technical.tsx
 * @description The codes and identifiers of a thing, closed until a person asks for them (UI-39).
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

import { App, Button } from 'antd';
import type { JSX } from 'react';
import { useT } from '../lib/language.tsx';

export interface TechnicalItem {
  readonly label: string;
  readonly value: string;
}

export function Technical(props: { readonly items: readonly TechnicalItem[] }): JSX.Element {
  const t = useT();
  const { message } = App.useApp();
  const copy = (value: string): void =>
    void navigator.clipboard.writeText(value).then(() => message.success(t('technical.copied')));
  return (
    <details className="bk-technical">
      <summary>{t('technical.title')}</summary>
      <dl>
        {props.items.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>
              <code>{item.value}</code>
              <Button
                size="small"
                aria-label={t('technical.copy', { name: item.label })}
                onClick={() => copy(item.value)}
              >
                {t('technical.copyShort')}
              </Button>
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
