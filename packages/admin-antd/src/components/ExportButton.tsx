/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/ExportButton.tsx
 * @description The button that exports a table: it opens the box where the rows and the format are chosen (UI-40, IO-01).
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

import { Button } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { useT } from '../lib/language.tsx';
import { ExportDialog } from './ExportDialog.tsx';
import type { ExportSource } from './ExportDialog.tsx';
import { Icon } from './icons.tsx';

export function ExportButton(props: ExportSource): JSX.Element {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button aria-haspopup="dialog" icon={<Icon names={['download']} size={16} />} onClick={() => setOpen(true)}>
        {t('table.export')}
      </Button>
      <ExportDialog {...props} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
