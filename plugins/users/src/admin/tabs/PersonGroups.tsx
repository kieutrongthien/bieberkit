/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/tabs/PersonGroups.tsx
 * @description The groups of a person, which conditions of permissions may name (ROL-09, UI-27).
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

import { Refusal, useAction, useCan, useText } from '@bieberkit/admin-antd';
import { Button, Form, Select } from 'antd';
import type { JSX } from 'react';
import type { Person } from '../lib/people.ts';
import { usePeopleApi } from '../lib/usePeople.ts';

export function PersonGroups(props: { readonly person: Person; readonly refresh: () => void }): JSX.Element {
  const { person, refresh } = props;
  const t = useText();
  const api = usePeopleApi();
  const manages = useCan('users.manage');
  const { run, busy, failure } = useAction();
  const save = async (values: { groups?: readonly string[] }): Promise<void> => {
    if (await run(() => api.setGroups(person.id, values.groups ?? []), t('users.person.groupsSaved'))) refresh();
  };
  return (
    <div className="bk-narrow-wide">
      {failure === undefined ? null : <Refusal error={failure} />}
      <Form
        name="bk-groups"
        layout="vertical"
        initialValues={{ groups: [...(person.groups ?? [])] }}
        onFinish={(values: { groups?: readonly string[] }) => void save(values)}
      >
        <Form.Item label={t('users.new.groups')} name="groups" extra={manages ? t('users.new.groupsHelp') : undefined}>
          <Select mode="tags" open={false} suffixIcon={null} disabled={!manages} />
        </Form.Item>
        {manages ? (
          <Button type="primary" htmlType="submit" loading={busy}>
            {t('users.person.save')}
          </Button>
        ) : null}
      </Form>
    </div>
  );
}
