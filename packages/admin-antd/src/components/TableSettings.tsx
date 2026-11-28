/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/TableSettings.tsx
 * @description The button of a table where a person shows, hides and moves its columns and chooses how dense it is (UI-40).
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

import { Button, Checkbox, Drawer, Flex, Grid, Popover, Segmented } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { useT } from '../lib/language.tsx';
import { arrange, isShown, moved, toggled } from '../lib/table.ts';
import type { Density, LayoutColumn, TableLayout } from '../lib/table.ts';
import { Icon } from './icons.tsx';

export interface SettingColumn extends LayoutColumn {
  readonly title: string;
}

const DENSITIES: readonly Density[] = ['comfortable', 'compact'];

export function TableSettings(props: {
  readonly columns: readonly SettingColumn[];
  readonly layout: TableLayout;
  readonly onChange: (layout: TableLayout) => void;
  readonly onReset: () => void;
}): JSX.Element {
  const { columns, layout, onChange } = props;
  const t = useT();
  const compact = Grid.useBreakpoint().md === false;
  const [open, setOpen] = useState(false);
  const ordered = arrange(columns, layout);
  const content = (
    <div className="bk-table-settings">
      <ul>
        {ordered.map((column, index) => (
          <li key={column.key}>
            <Checkbox
              checked={index === 0 || isShown(column, layout)}
              disabled={index === 0}
              onChange={() => onChange(toggled(columns, layout, column.key))}
            >
              {column.title}
            </Checkbox>
            {index === 0 ? null : (
              <span>
                <Button
                  size="small"
                  type="text"
                  aria-label={t('table.moveUp', { name: column.title })}
                  disabled={index === 1}
                  icon={<Icon names={['up']} size={14} />}
                  onClick={() => onChange(moved(columns, layout, column.key, -1))}
                />
                <Button
                  size="small"
                  type="text"
                  aria-label={t('table.moveDown', { name: column.title })}
                  disabled={index === ordered.length - 1}
                  icon={<Icon names={['down']} size={14} />}
                  onClick={() => onChange(moved(columns, layout, column.key, 1))}
                />
              </span>
            )}
          </li>
        ))}
      </ul>
      <Flex vertical gap={8}>
        <Segmented<Density>
          block
          aria-label={t('table.density')}
          value={layout.density}
          options={DENSITIES.map((value) => ({ value, label: t(`table.${value}`) }))}
          onChange={(density) => onChange({ ...layout, density })}
        />
        <Button type="link" onClick={props.onReset}>
          {t('table.reset')}
        </Button>
      </Flex>
    </div>
  );
  const button = (
    <Button icon={<Icon names={['columns']} size={16} />} {...(compact ? { onClick: () => setOpen(true) } : {})}>
      {t('table.columns')}
    </Button>
  );
  // A box beside the button does not fit a phone, so there it rises from the foot of the screen.
  if (compact)
    return (
      <>
        {button}
        <Drawer open={open} title={t('table.columns')} placement="bottom" onClose={() => setOpen(false)}>
          {content}
        </Drawer>
      </>
    );
  return (
    <Popover trigger="click" placement="bottomRight" content={content} destroyOnHidden>
      {button}
    </Popover>
  );
}
