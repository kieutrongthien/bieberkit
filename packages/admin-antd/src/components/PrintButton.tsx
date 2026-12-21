/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/PrintButton.tsx
 * @description The button of a record that prints its documents: one button, or a menu when the entity has several, with the wait and the reason that there is no file (MOD-14).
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

import { listDocuments } from '@bieberkit/admin-core';
import { Button, Dropdown, Tooltip } from 'antd';
import type { JSX } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useClient } from '../lib/context.ts';
import { useLanguage, useT } from '../lib/language.tsx';
import { usePrintRun } from '../lib/usePrintRun.ts';
import { Icon } from './icons.tsx';

/** The documents that the person may print of this record, as a button that makes the PDF and saves it. Nothing when there are none. */
export function PrintButton(props: { readonly entity: string; readonly id: string }): JSX.Element | null {
  const client = useClient();
  const { locale } = useLanguage();
  const t = useT();
  const run = usePrintRun();
  const documents = useQuery({
    queryKey: ['documents', props.entity, locale],
    queryFn: () => listDocuments(client, props.entity, locale),
    // The list changes with the roles of the person, which change rarely in one visit.
    staleTime: 5 * 60_000,
  });
  const found = documents.data ?? [];
  if (found.length === 0) return null;
  const busy = run.state.step === 'preparing';
  const print = (name: string): void => run.start(name, props.id, locale);
  const hint =
    run.state.step === 'preparing'
      ? t(run.state.slow ? 'document.slow' : 'document.preparing')
      : run.state.step === 'failed'
        ? t(run.state.problem)
        : run.state.step === 'ready'
          ? t('document.ready')
          : undefined;
  const label = t('document.print');
  const button =
    found.length === 1 ? (
      <Button
        loading={busy}
        icon={<Icon names={['download']} size={16} />}
        onClick={() => print(found[0]?.name ?? '')}
        {...(run.state.step === 'failed' ? { danger: true } : {})}
      >
        {found[0]?.label ?? label}
      </Button>
    ) : (
      <Dropdown
        trigger={['click']}
        menu={{ items: found.map((item) => ({ key: item.name, label: item.label })), onClick: ({ key }) => print(key) }}
      >
        <Button
          loading={busy}
          icon={<Icon names={['download']} size={16} />}
          {...(run.state.step === 'failed' ? { danger: true } : {})}
        >
          {label}
        </Button>
      </Dropdown>
    );
  return hint === undefined ? button : <Tooltip title={hint}>{button}</Tooltip>;
}
