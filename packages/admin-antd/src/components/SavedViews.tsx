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

import { Button, Dropdown, Form, Input, Modal } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { useT } from '../lib/language.tsx';
import { useTableViews } from '../lib/useTableState.ts';
import type { TableView } from '../lib/views.ts';
import { Icon } from './icons.tsx';

const OPEN = 'open:';
const DROP = 'drop:';

export function SavedViews(props: {
  /** What the views are kept under, such as `users`. */
  readonly table: string;
  /** The filters and the sort as they are now. */
  readonly current: Omit<TableView, 'name'>;
  readonly onApply: (view: TableView) => void;
}): JSX.Element {
  const t = useT();
  const { views, save, remove } = useTableViews(props.table);
  const [naming, setNaming] = useState(false);
  return (
    <>
      <Dropdown
        trigger={['click']}
        placement="bottomRight"
        menu={{
          items: [
            ...(views.length === 0
              ? [{ key: 'none', label: t('table.viewNone'), disabled: true }]
              : views.map((view) => ({ key: `${OPEN}${view.name}`, label: view.name }))),
            { type: 'divider' as const },
            { key: 'save', label: t('table.viewSave') },
            ...views.map((view) => ({
              key: `${DROP}${view.name}`,
              label: t('table.viewDelete', { name: view.name }),
              danger: true,
            })),
          ],
          onClick: ({ key }) => {
            if (key === 'save') setNaming(true);
            const chosen = views.find((view) => key === `${OPEN}${view.name}`);
            if (chosen !== undefined) props.onApply(chosen);
            if (key.startsWith(DROP)) remove(key.slice(DROP.length));
          },
        }}
      >
        <Button aria-haspopup="menu" icon={<Icon names={['views']} size={16} />}>
          {t('table.views')}
        </Button>
      </Dropdown>
      <Modal open={naming} title={t('table.viewSave')} footer={null} destroyOnHidden onCancel={() => setNaming(false)}>
        <Form
          name="bk-view"
          layout="vertical"
          requiredMark={false}
          onFinish={(values: { name: string }) => {
            save({ ...props.current, name: values.name.trim() });
            setNaming(false);
          }}
        >
          <Form.Item label={t('table.viewName')} name="name" rules={[{ required: true, whitespace: true, max: 40 }]}>
            <Input autoFocus />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            {t('form.save')}
          </Button>
        </Form>
      </Modal>
    </>
  );
}
