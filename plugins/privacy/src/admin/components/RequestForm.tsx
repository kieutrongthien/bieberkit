/**
 * BieberKit
 *
 * @file        plugins/privacy/src/admin/components/RequestForm.tsx
 * @description The form that makes a privacy request: what the person asked and who they are (PDP-03).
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
import { Button, Form, Input, Select } from 'antd';
import type { JSX } from 'react';

const API = '/api/v1/privacy/requests';
const KINDS = ['access', 'correction', 'deletion'] as const;

interface Draft {
  readonly kind: (typeof KINDS)[number];
  readonly subject: string;
}

export function RequestForm({
  onSaved,
  onCancel,
}: {
  readonly onSaved: () => void;
  readonly onCancel: () => void;
}): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const [form] = Form.useForm<Draft>();
  const save = useMutation({
    mutationFn: (draft: Draft) => client.request('POST', API, { body: draft }),
    onSuccess: onSaved,
  });
  return (
    <Form<Draft>
      form={form}
      layout="vertical"
      initialValues={{ kind: 'access', subject: '' }}
      disabled={save.isPending}
      onFinish={(draft) => {
        if (!save.isPending) save.mutate({ kind: draft.kind, subject: draft.subject.trim() });
      }}
    >
      <Form.Item name="kind" label={text('privacy.kind')} extra={text('privacy.kindHelp')}>
        <Select options={KINDS.map((kind) => ({ value: kind, label: text(`privacy.kind.${kind}`) }))} />
      </Form.Item>
      <Form.Item
        name="subject"
        label={text('privacy.subject')}
        extra={text('privacy.subjectHelp')}
        rules={[{ required: true, whitespace: true }]}
      >
        <Input maxLength={254} />
      </Form.Item>
      {save.isError && <Refusal error={save.error} />}
      <Button type="primary" htmlType="submit" loading={save.isPending}>
        {text('privacy.new')}
      </Button>
      <Button style={{ marginLeft: 8 }} disabled={save.isPending} onClick={onCancel}>
        {text('privacy.cancel')}
      </Button>
    </Form>
  );
}
