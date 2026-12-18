/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/admin/components/DefinitionForm.tsx
 * @description The form that makes a definition of a custom field, or changes one: the key and the type are set once, the label, the options, the order and whether it is needed can change (CF-02, CF-07).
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
import { Button, Form, Input, InputNumber, Select, Switch } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { FIELD_TYPES, optionsOf } from '../lib/rules.ts';
import type { DefinitionRow, FieldType } from '../lib/rules.ts';

const API = '/api/v1/custom-fields/definitions';

interface Draft {
  readonly key: string;
  readonly type: FieldType;
  readonly en: string;
  readonly vi: string;
  readonly zh: string;
  readonly options: string[];
  readonly required: boolean;
  readonly position: number;
}

/** The labels that were written: English is needed, and the other languages only when they hold something. */
const labelOf = (draft: Draft): Record<string, string> =>
  Object.fromEntries(
    (['en', 'vi', 'zh'] as const).flatMap((language) => {
      const written = draft[language].trim();
      return written === '' ? [] : [[language, written]];
    }),
  );

export function DefinitionForm({
  entity,
  initial,
  onSaved,
  onCancel,
  onDirty,
  onBusy,
}: {
  readonly entity: string;
  readonly initial?: DefinitionRow;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
  readonly onDirty: (dirty: boolean) => void;
  readonly onBusy: (busy: boolean) => void;
}): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const [form] = Form.useForm<Draft>();
  const [dirty, setDirty] = useState(false);
  const type = Form.useWatch('type', form);
  const values: Draft =
    initial === undefined
      ? { key: '', type: 'text', en: '', vi: '', zh: '', options: [], required: false, position: 0 }
      : {
          key: initial.key,
          type: initial.type,
          en: initial.label['en'] ?? '',
          vi: initial.label['vi'] ?? '',
          zh: initial.label['zh'] ?? '',
          options: [...initial.options],
          required: initial.required,
          position: initial.position,
        };
  const change = (next: boolean) => {
    setDirty(next);
    onDirty(next);
  };
  const save = useMutation({
    mutationFn: async (draft: Draft): Promise<void> => {
      const options = draft.type === 'select' ? { options: optionsOf(draft.options) } : {};
      if (initial === undefined) {
        await client.request('POST', API, {
          body: {
            entity,
            key: draft.key.trim(),
            type: draft.type,
            label: labelOf(draft),
            required: draft.required,
            position: draft.position,
            ...options,
          },
        });
        return;
      }
      await client.request('PATCH', `${API}/${initial.id}`, {
        headers: { 'if-match': `"${String(initial.version)}"` },
        body: { label: labelOf(draft), required: draft.required, position: draft.position, ...options },
      });
    },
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
      <FormSection
        title={text('custom-fields.formTitle')}
        description={text(initial === undefined ? 'custom-fields.formHelp' : 'custom-fields.formHelpFixed')}
      >
        <Form.Item
          name="key"
          label={text('custom-fields.key')}
          extra={text('custom-fields.keyHelp')}
          rules={[
            {
              required: true,
              whitespace: true,
              pattern: /^[a-z][A-Za-z0-9]{0,39}$/,
              message: text('custom-fields.keyRule'),
            },
          ]}
        >
          <Input maxLength={40} disabled={initial !== undefined} />
        </Form.Item>
        <Form.Item name="type" label={text('custom-fields.type')}>
          <Select
            disabled={initial !== undefined}
            options={FIELD_TYPES.map((kind) => ({ value: kind, label: text(`custom-fields.types.${kind}`) }))}
          />
        </Form.Item>
        {type === 'select' ? (
          <Form.Item
            name="options"
            label={text('custom-fields.options')}
            extra={text('custom-fields.optionsHelp')}
            rules={[{ required: true, type: 'array', min: 1, max: 50 }]}
          >
            <Select mode="tags" virtual={false} tokenSeparators={[',']} open={false} />
          </Form.Item>
        ) : null}
        <Form.Item name="en" label={text('custom-fields.labelEn')} rules={[{ required: true, whitespace: true }]}>
          <Input maxLength={100} />
        </Form.Item>
        <Form.Item name="vi" label={text('custom-fields.labelVi')}>
          <Input maxLength={100} />
        </Form.Item>
        <Form.Item name="zh" label={text('custom-fields.labelZh')}>
          <Input maxLength={100} />
        </Form.Item>
        <Form.Item
          name="required"
          label={text('custom-fields.required')}
          extra={text('custom-fields.requiredHelp')}
          valuePropName="checked"
        >
          <Switch />
        </Form.Item>
        <Form.Item name="position" label={text('custom-fields.position')} extra={text('custom-fields.positionHelp')}>
          <InputNumber min={0} max={10_000} precision={0} style={{ width: '100%' }} />
        </Form.Item>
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
        {text('custom-fields.cancel')}
      </Button>
    </Form>
  );
}
