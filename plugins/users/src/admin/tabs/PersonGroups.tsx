/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/tabs/PersonGroups.tsx
 * @description The groups of a person, typed as names and saved with the bar (UI-27, USR-09).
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

import { FormSection, Refusal, SaveBar, useAction, useCan, useText } from '@bieberkit/admin-antd';
import { Form, Select } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import type { Person } from '../lib/people.ts';
import { usePeopleApi } from '../lib/usePeople.ts';

interface Values {
  readonly groups?: readonly string[];
}

export function PersonGroups(props: { readonly person: Person; readonly refresh: () => void }): JSX.Element {
  const { person, refresh } = props;
  const t = useText();
  const api = usePeopleApi();
  const manages = useCan('users.manage');
  const { run, busy, failure } = useAction();
  const [form] = Form.useForm<Values>();
  const [dirty, setDirty] = useState(false);
  const held = [...(person.groups ?? [])];
  const save = async (values: Values): Promise<void> => {
    if (await run(() => api.setGroups(person.id, values.groups ?? []), t('users.person.groupsSaved'))) {
      setDirty(false);
      refresh();
    }
  };
  return (
    <>
      {failure === undefined ? null : <Refusal error={failure} />}
      <FormSection title={t('users.new.groups')} description={t('users.person.groupsText')}>
        <Form<Values>
          key={held.join('\n')}
          form={form}
          name="bk-groups"
          layout="vertical"
          initialValues={{ groups: held }}
          onValuesChange={(_changed, values) => setDirty((values.groups ?? []).join('\n') !== held.join('\n'))}
          onFinish={(values) => void save(values)}
        >
          <Form.Item
            label={t('users.new.groups')}
            name="groups"
            extra={manages ? t('users.new.groupsHelp') : undefined}
          >
            <Select mode="tags" open={false} suffixIcon={null} disabled={!manages} />
          </Form.Item>
        </Form>
      </FormSection>
      <SaveBar
        dirty={dirty}
        busy={busy}
        onSave={() => form.submit()}
        onDiscard={() => {
          form.resetFields();
          setDirty(false);
        }}
      />
    </>
  );
}
