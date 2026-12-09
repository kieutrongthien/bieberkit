/**
 * BieberKit
 *
 * @file        plugins/redirects/src/admin/components/RedirectForm.tsx
 * @description Edits a redirect in a focused form with validation and unsaved-change protection.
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

import { FormSection, Refusal, SaveBar, useAdminClient, useText } from '@bieberkit/admin-antd';
import { useMutation } from '@tanstack/react-query';
import { Button, Form, Input, Select } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
interface Draft {
  readonly source: string;
  readonly target?: string;
  readonly status: number;
}
const statuses = [301, 302, 307, 308, 410] as const;
export function RedirectForm({
  initial,
  onSaved,
  onCancel,
  onDirty,
  onBusy,
}: {
  readonly initial?: Draft;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
  readonly onDirty: (dirty: boolean) => void;
  readonly onBusy: (busy: boolean) => void;
}): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const [form] = Form.useForm<Draft>();
  const [dirty, setDirty] = useState(false);
  const values = initial ?? { source: '', target: '', status: 301 };
  const status: number | undefined = Form.useWatch('status', form);
  const change = (next: boolean) => {
    setDirty(next);
    onDirty(next);
  };
  const save = useMutation({
    mutationFn: (draft: Draft) =>
      client.request('PUT', '/api/v1/redirects/rules', {
        body: draft.status === 410 ? { source: draft.source, status: 410 } : draft,
      }),
    onMutate: () => onBusy(true),
    onSettled: () => onBusy(false),
    onSuccess: () => {
      change(false);
      onSaved();
    },
  });
  return (
    <Form<Draft>
      form={form}
      layout="vertical"
      initialValues={values}
      disabled={save.isPending}
      onValuesChange={() => change(true)}
      onFinish={(draft) => {
        if (!save.isPending) save.mutate(draft);
      }}
    >
      <FormSection title={text('redirects.destinationTitle')} description={text('redirects.destinationHelp')}>
        <Form.Item
          name="source"
          label={text('redirects.source')}
          extra={text('redirects.sourceHelp')}
          rules={[{ required: true, whitespace: true }]}
        >
          <Input readOnly={initial !== undefined} maxLength={2048} placeholder="/old-page" />
        </Form.Item>
        <Form.Item
          name="status"
          label={text('redirects.status')}
          extra={text('redirects.statusHelp')}
          rules={[{ required: true }]}
        >
          <Select
            virtual={false}
            options={statuses.map((value) => ({ value, label: text('redirects.' + String(value)) }))}
          />
        </Form.Item>
        {status !== 410 ? (
          <Form.Item
            name="target"
            label={text('redirects.target')}
            rules={[{ required: true, whitespace: true, message: text('redirects.targetRequired') }]}
          >
            <Input maxLength={2048} placeholder="/en/new-page" />
          </Form.Item>
        ) : (
          <p>{text('redirects.removedHelp')}</p>
        )}
      </FormSection>
      {save.isError && <Refusal error={save.error} />}
      <SaveBar
        dirty={dirty}
        busy={save.isPending}
        onSave={() => form.submit()}
        onDiscard={() => {
          form.setFieldsValue(values);
          change(false);
          save.reset();
        }}
      />
      <Button style={{ marginTop: 16 }} disabled={save.isPending} onClick={onCancel}>
        {text('redirects.cancel')}
      </Button>
    </Form>
  );
}
