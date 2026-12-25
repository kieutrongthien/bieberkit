/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/SavedViews.tsx
 * @description The saved views of a table: bring one back, keep the filters of now under a name, or delete one (UI-40).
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

import type { JSX } from 'react';
import { useTableViews } from '../lib/useTableState.ts';
import type { TableView } from '../lib/views.ts';
import { ViewsMenu } from './ViewsMenu.tsx';

export function SavedViews(props: {
  /** What the views are kept under, such as `users`. */
  readonly table: string;
  /** The filters and the sort as they are now. */
  readonly current: Omit<TableView, 'name'>;
  readonly onApply: (view: TableView) => void;
}): JSX.Element {
  const { views, save, remove } = useTableViews(props.table);
  return (
    <ViewsMenu
      names={views.map((view) => view.name)}
      onOpen={(name) => {
        const chosen = views.find((view) => view.name === name);
        if (chosen !== undefined) props.onApply(chosen);
      }}
      onSave={(name) => save({ ...props.current, name })}
      onRemove={remove}
    />
  );
}
