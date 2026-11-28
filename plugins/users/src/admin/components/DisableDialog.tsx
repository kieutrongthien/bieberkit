/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/components/DisableDialog.tsx
 * @description The dialog that asks why a person is disabled, which the audit keeps (UI-27, USR-05).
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
import { Button, Flex, Form, Input, Modal } from 'antd';
import type { JSX } from 'react';

export function DisableDialog(props: {
  /** The name of the person, or nothing when nothing is asked. */
  readonly name: string | undefined;
  readonly onCancel: () => void;
  readonly onDisable: (reason: string) => void;
}): JSX.Element {
  const t = useText();
  return (
    <Modal
      open={props.name !== undefined}
      title={t('users.person.disableTitle', { name: props.name ?? '' })}
      footer={null}
      destroyOnHidden
      onCancel={props.onCancel}
    >
      <Form
        name="bk-disable"
        layout="vertical"
        onFinish={(values: { reason: string }) => props.onDisable(values.reason)}
        requiredMark={false}
      >
        <p>{t('users.person.disableText')}</p>
        <Form.Item label={t('users.person.reason')} name="reason" rules={[{ required: true, max: 500 }]}>
          <Input.TextArea rows={3} autoFocus />
        </Form.Item>
        <Flex justify="flex-end" gap="small">
          <Button onClick={props.onCancel}>{t('users.cancel')}</Button>
          <Button type="primary" danger htmlType="submit">
            {t('users.person.disable')}
          </Button>
        </Flex>
      </Form>
    </Modal>
  );
}
