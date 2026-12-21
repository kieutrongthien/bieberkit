/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/admin/components/SecretDialog.tsx
 * @description The dialog that shows a new signing secret once, with a copy button (WH-01).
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
import { Alert, Button, Modal, Typography } from 'antd';
import type { JSX } from 'react';

/** Shows a new secret, which is the only time that it is seen. */
export function SecretDialog({
  secret,
  onClose,
}: {
  readonly secret: string | undefined;
  readonly onClose: () => void;
}): JSX.Element {
  const text = useText();
  return (
    <Modal
      open={secret !== undefined}
      title={text('webhooks.secretTitle')}
      onCancel={onClose}
      destroyOnHidden
      mask={{ closable: false }}
      footer={
        <Button type="primary" onClick={onClose}>
          {text('webhooks.secretDone')}
        </Button>
      }
    >
      <Alert type="warning" showIcon message={text('webhooks.secretHelp')} style={{ marginBottom: 16 }} />
      <Typography.Text code copyable style={{ overflowWrap: 'anywhere' }}>
        {secret ?? ''}
      </Typography.Text>
    </Modal>
  );
}
