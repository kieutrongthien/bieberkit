/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/tabs/PersonProfile.tsx
 * @description The profile of a person: name and email with a bar that saves them, their sign in, and apart from both the actions that cannot be taken back (UI-27, USR-03, USR-07, USR-11).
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

import {
  FormSection,
  Refusal,
  SaveBar,
  StatusBadge,
  Technical,
  useAction,
  useAdminNavigate,
  useCan,
  useConfirm,
  useText,
} from '@bieberkit/admin-antd';
import { Alert, Button, Flex, Form, Input } from 'antd';
import { useEffect, useState } from 'react';
import type { JSX } from 'react';
import type { Person } from '../lib/people.ts';
import { useManagedElsewhere, usePeopleApi } from '../lib/usePeople.ts';

interface Values {
  readonly name: string;
  readonly email: string;
}

export function PersonProfile(props: { readonly person: Person; readonly refresh: () => void }): JSX.Element {
  const { person, refresh } = props;
  const t = useText();
  const api = usePeopleApi();
  const navigate = useAdminNavigate();
  const confirm = useConfirm();
  const manages = useCan('users.manage');
  const resetsFactor = useCan('users.reset-mfa');
  const managed = useManagedElsewhere(person);
  const { run, busy, failure } = useAction();
  const [form] = Form.useForm<Values>();
  const [dirty, setDirty] = useState(false);
  const [removed, setRemoved] = useState(false);
  const editable = manages && !managed;

  // The page is left only after the bar is gone, so that leaving a person who was deleted asks nothing.
  useEffect(() => {
    if (removed) navigate('/users', { replace: true });
  }, [removed, navigate]);

  const change = async (values: Values): Promise<void> => {
    if (await run(() => api.change(person.id, values), t('users.person.saved'))) {
      setDirty(false);
      refresh();
    }
  };
  const resetFactor = async (): Promise<void> => {
    const yes = await confirm({
      title: t('users.person.resetFactorTitle', { name: person.name }),
      text: t('users.person.resetFactorAsk'),
      confirm: t('users.person.resetFactor'),
      danger: true,
    });
    if (yes && (await run(() => api.resetSecondFactor(person.id), t('users.person.factorReset')))) refresh();
  };
  const remove = async (): Promise<void> => {
    const yes = await confirm({
      title: t('users.person.deleteAsk', { name: person.name }),
      text: t('users.person.deleteText'),
      confirm: t('users.person.delete'),
      danger: true,
    });
    if (yes && (await run(() => api.remove(person.id), t('users.person.deleted')))) {
      setDirty(false);
      setRemoved(true);
    }
  };

  return (
    <>
      {person.source === 'local' ? null : (
        <Alert
          type="info"
          showIcon
          title={t('users.person.managed', { source: person.source })}
          style={{ marginBottom: 16 }}
        />
      )}
      {failure === undefined ? null : <Refusal error={failure} />}
      <FormSection title={t('users.profile.section')} description={t('users.profile.sectionText')}>
        <Form<Values>
          // A save that was read again starts the form from what the server holds.
          key={`${person.name}\n${person.email}`}
          form={form}
          name="bk-person"
          layout="vertical"
          initialValues={{ name: person.name, email: person.email }}
          onValuesChange={(_changed, values) => setDirty(values.name !== person.name || values.email !== person.email)}
          onFinish={(values) => void change(values)}
          requiredMark={false}
        >
          <Form.Item label={t('users.new.name')} name="name" rules={[{ required: true, max: 120 }]}>
            <Input readOnly={!editable} />
          </Form.Item>
          <Form.Item label={t('users.auth.email')} name="email" rules={[{ required: true, type: 'email' }]}>
            <Input readOnly={!editable} />
          </Form.Item>
        </Form>
      </FormSection>
      <FormSection title={t('users.security.section')} description={t('users.security.sectionText')}>
        <Flex gap="middle" align="center" wrap>
          <StatusBadge tone={person.mfaEnabled ? 'success' : 'neutral'}>
            {t(person.mfaEnabled ? 'users.security.factorOn' : 'users.security.factorOff')}
          </StatusBadge>
          {resetsFactor && person.mfaEnabled ? (
            <Button disabled={busy} onClick={() => void resetFactor()}>
              {t('users.person.resetFactor')}
            </Button>
          ) : null}
        </Flex>
      </FormSection>
      {manages ? (
        <FormSection title={t('users.danger.section')} description={t('users.danger.sectionText')}>
          <Button danger disabled={busy} onClick={() => void remove()}>
            {t('users.person.delete')}
          </Button>
        </FormSection>
      ) : null}
      <div style={{ paddingTop: 20 }}>
        <Technical
          items={[
            { label: t('users.technical.id'), value: person.id },
            { label: t('users.technical.source'), value: person.source },
          ]}
        />
      </div>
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
