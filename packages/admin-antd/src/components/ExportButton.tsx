/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/ExportButton.tsx
 * @description The button that exports a table to CSV: every row that matches, or the chosen ones (UI-40, IO-04).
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

import { Button, Dropdown } from 'antd';
import type { JSX } from 'react';
import { useT } from '../lib/language.tsx';
import { Icon } from './icons.tsx';

export function ExportButton(props: {
  /** How many rows are chosen. */
  readonly chosen?: number;
  readonly busy?: boolean;
  readonly onExport: (what: 'all' | 'chosen') => void;
}): JSX.Element {
  const t = useT();
  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={{
        items: [
          { key: 'all', label: t('table.exportAll') },
          ...((props.chosen ?? 0) === 0 ? [] : [{ key: 'chosen', label: t('table.exportSelected') }]),
        ],
        onClick: ({ key }) => props.onExport(key === 'chosen' ? 'chosen' : 'all'),
      }}
    >
      <Button aria-haspopup="menu" loading={props.busy === true} icon={<Icon names={['download']} size={16} />}>
        {t('table.export')}
      </Button>
    </Dropdown>
  );
}
