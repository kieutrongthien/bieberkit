/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/ViewsMenu.tsx
 * @description One button for the views that a person saved: open one, save the list as it is now, delete one.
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
import { Icon } from './icons.tsx';

const OPEN = 'open:';
const DROP = 'drop:';

export function ViewsMenu(props: {
  readonly names: readonly string[];
  readonly onOpen: (name: string) => void;
  /** Keeps the list as it is now under this name. */
  readonly onSave: (name: string) => void;
  readonly onRemove: (name: string) => void;
}): JSX.Element {
  const t = useT();
  const { names } = props;
  const [naming, setNaming] = useState(false);
  return (
    <>
      <Dropdown
        trigger={['click']}
        placement="bottomRight"
        menu={{
          items: [
            ...(names.length === 0
              ? [{ key: 'none', label: t('table.viewNone'), disabled: true }]
              : names.map((name) => ({ key: `${OPEN}${name}`, label: name }))),
            { type: 'divider' as const },
            { key: 'save', label: t('table.viewSave') },
            ...names.map((name) => ({
              key: `${DROP}${name}`,
              label: t('table.viewDelete', { name }),
              danger: true,
            })),
          ],
          onClick: ({ key }) => {
            if (key === 'save') setNaming(true);
            if (key.startsWith(OPEN)) props.onOpen(key.slice(OPEN.length));
            if (key.startsWith(DROP)) props.onRemove(key.slice(DROP.length));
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
            props.onSave(values.name.trim());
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
