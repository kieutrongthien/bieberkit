/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/ImportButton.tsx
 * @description The button that imports into a table, shown only to who may, and the window that it opens (IO-02, UI-40).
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

import { readImportRights } from '@bieberkit/admin-core';
import { useQuery } from '@tanstack/react-query';
import { Button } from 'antd';
import { lazy, Suspense, useState } from 'react';
import type { JSX } from 'react';
import { useClient } from '../lib/context.ts';
import { useT } from '../lib/language.tsx';
import { Icon } from './icons.tsx';

const Wizard = lazy(() => import('./ImportWizard.tsx'));

export interface ImportButtonProps {
  /** The kind of data: the name of an entity, or one that a module declares, such as `users.people`. */
  readonly definition: string;
  /** The words for the data, such as "Users". */
  readonly name: string;
  readonly doneNote?: string;
  /** Rows were written: read the list again. */
  readonly onImported: () => void;
}

export function ImportButton(props: ImportButtonProps): JSX.Element | null {
  const client = useClient();
  const t = useT();
  const [open, setOpen] = useState(false);
  const rights = useQuery({
    queryKey: ['transfers', 'rights', props.definition],
    queryFn: async () => (await readImportRights(client, props.definition)) ?? null,
    staleTime: 60_000,
  });
  if (rights.data == null) return null;
  return (
    <>
      <Button aria-haspopup="dialog" icon={<Icon names={['upload']} size={16} />} onClick={() => setOpen(true)}>
        {t('import.open')}
      </Button>
      {open ? (
        <Suspense fallback={null}>
          <Wizard {...props} rights={rights.data} onClose={() => setOpen(false)} />
        </Suspense>
      ) : null}
    </>
  );
}
