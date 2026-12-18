/**
 * BieberKit
 *
 * @file        plugins/privacy/src/admin/components/Details.tsx
 * @description The details of a privacy request: its reason, the file of an access request, and what the answer left out or spared (PDP-03).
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
import { Descriptions, Drawer } from 'antd';
import type { JSX } from 'react';
import type { RequestRow } from '../lib/read.ts';

const list = (items: readonly string[]): string => (items.length === 0 ? '-' : items.join(', '));

export function Details({
  request,
  onClose,
}: {
  readonly request: RequestRow | undefined;
  readonly onClose: () => void;
}): JSX.Element {
  const text = useText();
  return (
    <Drawer open={request !== undefined} title={text('privacy.details')} onClose={onClose} size="large" destroyOnHidden>
      {request !== undefined && (
        <Descriptions column={1} size="small" bordered>
          <Descriptions.Item label={text('privacy.subject')}>{request.subject}</Descriptions.Item>
          <Descriptions.Item label={text('privacy.kind')}>{text(`privacy.kind.${request.kind}`)}</Descriptions.Item>
          <Descriptions.Item label={text('privacy.status')}>
            {text(`privacy.status.${request.status}`)}
          </Descriptions.Item>
          <Descriptions.Item label={text('privacy.note')}>{request.note ?? '-'}</Descriptions.Item>
          <Descriptions.Item label={text('privacy.file')}>
            {request.file === null ? (
              '-'
            ) : (
              <a href={request.file} rel="noreferrer">
                {text('privacy.download')}
              </a>
            )}
          </Descriptions.Item>
          <Descriptions.Item label={text('privacy.unmatched')}>{list(request.unmatched)}</Descriptions.Item>
          <Descriptions.Item label={text('privacy.unreadable')}>{list(request.unreadable)}</Descriptions.Item>
          <Descriptions.Item label={text('privacy.held')}>{list(request.held)}</Descriptions.Item>
        </Descriptions>
      )}
    </Drawer>
  );
}
