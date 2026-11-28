/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/tabs/PersonProfile.tsx
 * @description The profile of a person and the actions on their account: change, disable and enable, password and invitation links, reset of the second factor, and delete (USR-05 to USR-07, USR-10, USR-11, UI-27).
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

import { Refusal, useAction, useAdminNavigate, useCan, useText } from '@bieberkit/admin-antd';
import { Alert, Button, Flex, Form, Input, Modal, Popconfirm, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import type { Person } from '../lib/people.ts';
import { useManagedElsewhere, usePeopleApi } from '../lib/usePeople.ts';

export function PersonProfile(props: { readonly person: Person; readonly refresh: () => void }): JSX.Element {
  const { person, refresh } = props;
  const t = useText();
  const api = usePeopleApi();
  const navigate = useAdminNavigate();
  const manages = useCan('users.manage');
  const resetsFactor = useCan('users.reset-mfa');
  const managed = useManagedElsewhere(person);
  const { run, busy, failure } = useAction();
  const [disabling, setDisabling] = useState(false);
  const editable = manages && !managed;

  const change = async (values: { name: string; email: string }): Promise<void> => {
    if (await run(() => api.change(person.id, values), t('users.person.saved'))) refresh();
  };
  const act = async (task: () => Promise<void>, done: string): Promise<void> => {
    if (await run(task, t(done))) refresh();
  };
  const remove = async (): Promise<void> => {
    if (await run(() => api.remove(person.id), t('users.person.deleted'))) navigate('/users', { replace: true });
  };

  return (
    <div className="bk-narrow-wide">
      {person.source === 'local' ? null : (
        <Alert
          type="info"
          showIcon
          title={t('users.person.managed', { source: person.source })}
          style={{ marginBottom: 16 }}
        />
      )}
      {failure === undefined ? null : <Refusal error={failure} />}
      <Form
        name="bk-person"
        layout="vertical"
        initialValues={{ name: person.name, email: person.email }}
        onFinish={(values: { name: string; email: string }) => void change(values)}
        requiredMark={false}
      >
        <Form.Item label={t('users.new.name')} name="name" rules={[{ required: true, max: 120 }]}>
          <Input readOnly={!editable} />
        </Form.Item>
        <Form.Item label={t('users.auth.email')} name="email" rules={[{ required: true, type: 'email' }]}>
          <Input readOnly={!editable} />
        </Form.Item>
        {editable ? (
          <Button type="primary" htmlType="submit" loading={busy}>
            {t('users.person.save')}
          </Button>
        ) : null}
      </Form>
      {manages || resetsFactor ? (
        <>
          <Typography.Title level={3} style={{ marginTop: 32 }}>
            {t('users.person.actions')}
          </Typography.Title>
          <Flex gap="small" wrap>
            {editable && person.status === 'disabled' ? (
              <Button disabled={busy} onClick={() => void act(() => api.enable(person.id), 'users.person.enabled')}>
                {t('users.person.enable')}
              </Button>
            ) : null}
            {editable && person.status !== 'disabled' ? (
              <Button disabled={busy} onClick={() => setDisabling(true)}>
                {t('users.person.disable')}
              </Button>
            ) : null}
            {manages && person.status === 'active' ? (
              <Button
                disabled={busy}
                onClick={() => void act(() => api.resetPassword(person.id), 'users.person.passwordLinkSent')}
              >
                {t('users.person.passwordLink')}
              </Button>
            ) : null}
            {manages && person.status === 'invited' ? (
              <Button
                disabled={busy}
                onClick={() => void act(() => api.resendInvite(person.id), 'users.person.inviteSent')}
              >
                {t('users.person.invite')}
              </Button>
            ) : null}
            {resetsFactor && person.mfaEnabled ? (
              <Popconfirm
                title={t('users.person.resetFactor')}
                description={t('users.person.resetFactorAsk')}
                okText={t('users.confirm')}
                cancelText={t('users.cancel')}
                onConfirm={() => act(() => api.resetSecondFactor(person.id), 'users.person.factorReset')}
              >
                <Button danger disabled={busy}>
                  {t('users.person.resetFactor')}
                </Button>
              </Popconfirm>
            ) : null}
            {manages ? (
              <Popconfirm
                title={t('users.person.deleteAsk', { name: person.name })}
                okText={t('users.person.delete')}
                cancelText={t('users.cancel')}
                onConfirm={remove}
              >
                <Button danger disabled={busy}>
                  {t('users.person.delete')}
                </Button>
              </Popconfirm>
            ) : null}
          </Flex>
        </>
      ) : null}
      <Modal
        open={disabling}
        title={t('users.person.disableTitle')}
        footer={null}
        destroyOnHidden
        onCancel={() => setDisabling(false)}
      >
        <Form
          name="bk-disable"
          layout="vertical"
          onFinish={(values: { reason: string }) => {
            setDisabling(false);
            void act(() => api.disable(person.id, values.reason), 'users.person.disabledDone');
          }}
          requiredMark={false}
        >
          <Form.Item label={t('users.person.reason')} name="reason" rules={[{ required: true, max: 500 }]}>
            <Input.TextArea rows={3} autoFocus />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            {t('users.person.disable')}
          </Button>
        </Form>
      </Modal>
    </div>
  );
}
