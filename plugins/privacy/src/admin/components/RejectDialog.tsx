/**
 * BieberKit
 *
 * @file        plugins/privacy/src/admin/components/RejectDialog.tsx
 * @description The window that asks why a privacy request is rejected, because a rejection with no reason is refused (PDP-03).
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

import { Refusal, useAdminClient, useText } from '@bieberkit/admin-antd';
import { useMutation } from '@tanstack/react-query';
import { Button, Form, Input, Modal } from 'antd';
import type { JSX } from 'react';
import type { RequestRow } from '../lib/read.ts';

const API = '/api/v1/privacy/requests';

export function RejectDialog({
  request,
  onDone,
  onCancel,
}: {
  readonly request: RequestRow | undefined;
  readonly onDone: () => void;
  readonly onCancel: () => void;
}): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const [form] = Form.useForm<{ note: string }>();
  const reject = useMutation({
    mutationFn: (note: string) =>
      client.request('POST', `${API}/${request?.id ?? ''}/actions/reject`, { body: { note: note.trim() } }),
    onSuccess: () => {
      form.resetFields();
      onDone();
    },
  });
  return (
    <Modal
      open={request !== undefined}
      title={text('privacy.rejectTitle')}
      onCancel={onCancel}
      destroyOnHidden
      footer={null}
    >
      <Form<{ note: string }>
        form={form}
        layout="vertical"
        disabled={reject.isPending}
        onFinish={(values) => reject.mutate(values.note)}
      >
        <Form.Item
          name="note"
          label={text('privacy.note')}
          extra={text('privacy.noteHelp')}
          rules={[{ required: true, whitespace: true }]}
        >
          <Input.TextArea autoSize={{ minRows: 3, maxRows: 8 }} maxLength={2000} />
        </Form.Item>
        {reject.isError && <Refusal error={reject.error} />}
        <Button type="primary" danger htmlType="submit" loading={reject.isPending}>
          {text('privacy.reject')}
        </Button>
      </Form>
    </Modal>
  );
}
