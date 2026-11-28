/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/BulkResult.tsx
 * @description What an action on many rows did: how many were done, and why each other one was not (UI-40).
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

import { Alert } from 'antd';
import type { JSX } from 'react';
import type { BulkOutcomes } from '../lib/bulk.ts';
import { useT } from '../lib/language.tsx';

export function BulkResult(props: {
  readonly outcome: BulkOutcomes | undefined;
  readonly onClose: () => void;
}): JSX.Element | null {
  const t = useT();
  const { outcome } = props;
  if (outcome === undefined) return null;
  const { done, failed } = outcome;
  const title = [
    t('table.bulkDone', { count: done }),
    ...(failed.length === 0 ? [] : [t('table.bulkFailed', { count: failed.length })]),
  ].join(' · ');
  return (
    <Alert
      type={failed.length === 0 ? 'success' : 'warning'}
      showIcon
      closable={{ onClose: props.onClose }}
      style={{ marginBottom: 16 }}
      title={title}
      {...(failed.length === 0
        ? {}
        : {
            description: (
              <ul className="bk-bulk-failed">
                {failed.map((item) => (
                  <li key={`${item.name}:${item.message}`}>
                    <strong>{item.name}</strong>: {item.message}
                  </li>
                ))}
              </ul>
            ),
          })}
    />
  );
}
