/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/admin/components/EndpointForm.tsx
 * @description The form that makes or changes a webhook endpoint, and hands on the secret of a new one (WH-01).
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
import { Button, Form, Input, Select, Switch } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import type { EndpointRow } from '../lib/read.ts';

const API = '/api/v1/webhooks/endpoints';

interface Draft {
  readonly name: string;
  readonly url: string;
  readonly events: string[];
  readonly enabled: boolean;
}

/** Makes an endpoint, or changes one. A new endpoint answers its secret, which `onSaved` hands on to be shown. */
export function EndpointForm({
  initial,
  onSaved,
  onCancel,
  onDirty,
  onBusy,
}: {
  readonly initial?: EndpointRow;
  readonly onSaved: (secret: string | undefined) => void;
  readonly onCancel: () => void;
  readonly onDirty: (dirty: boolean) => void;
  readonly onBusy: (busy: boolean) => void;
}): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const [form] = Form.useForm<Draft>();
  const [dirty, setDirty] = useState(false);
  const values: Draft =
    initial === undefined
      ? { name: '', url: '', events: ['*'], enabled: true }
      : { name: initial.name, url: initial.url, events: [...initial.events], enabled: initial.enabled };
  const change = (next: boolean) => {
    setDirty(next);
    onDirty(next);
  };
  const save = useMutation({
    mutationFn: async (draft: Draft): Promise<string | undefined> => {
      const answer =
        initial === undefined
          ? await client.request('POST', API, { body: draft })
          : await client.request('PATCH', `${API}/${initial.id}`, { body: draft });
      const secret: unknown = Reflect.get(Object(Reflect.get(Object(answer), 'data')), 'secret');
      return typeof secret === 'string' ? secret : undefined;
    },
    onMutate: () => onBusy(true),
    onSettled: () => onBusy(false),
    onSuccess: (secret) => {
      change(false);
      onSaved(secret);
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
      <FormSection title={text('webhooks.formTitle')} description={text('webhooks.formHelp')}>
        <Form.Item name="name" label={text('webhooks.name')} rules={[{ required: true, whitespace: true }]}>
          <Input maxLength={100} />
        </Form.Item>
        <Form.Item
          name="url"
          label={text('webhooks.url')}
          extra={text('webhooks.urlHelp')}
          rules={[{ required: true, whitespace: true }]}
        >
          <Input maxLength={2000} placeholder="https://example.com/hooks/bieberkit" />
        </Form.Item>
        <Form.Item
          name="events"
          label={text('webhooks.events')}
          extra={text('webhooks.eventsHelp')}
          rules={[{ required: true, type: 'array', min: 1, max: 20 }]}
        >
          <Select mode="tags" virtual={false} tokenSeparators={[',', ' ']} open={false} placeholder="crm.deal.*" />
        </Form.Item>
        {initial === undefined ? null : (
          <Form.Item name="enabled" label={text('webhooks.enabled')} valuePropName="checked">
            <Switch />
          </Form.Item>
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
        {text('webhooks.cancel')}
      </Button>
    </Form>
  );
}
