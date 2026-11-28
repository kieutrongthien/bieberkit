/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/components/BulkPeople.tsx
 * @description What can be done with the people that are chosen in the list: each action for those who take it, with the answer of what was done (UI-27, UI-40).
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

import { runForEach, SelectionBar, useCan, useConfirm, useText } from '@bieberkit/admin-antd';
import type { BulkOutcomes, Selection } from '@bieberkit/admin-antd';
import { Button, Flex, Form, Input, Modal, Select } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import type { Person, RoleRef } from '../lib/people.ts';
import { assignmentOutcome } from '../lib/roles.ts';
import { usePeopleApi } from '../lib/usePeople.ts';
import type { PersonAction } from '../lib/usePersonActions.ts';

export function BulkPeople(props: {
  readonly selection: Selection<Person>;
  readonly actionsOf: (person: Person) => readonly PersonAction[];
  readonly roles: readonly RoleRef[];
  readonly onDone: (outcome: BulkOutcomes) => void;
}): JSX.Element {
  const { selection, actionsOf } = props;
  const t = useText();
  const api = usePeopleApi();
  const confirm = useConfirm();
  const manages = useCan('users.manage');
  const givesRoles = useCan('roles.manage');
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<'disable' | 'role' | undefined>();
  const chosen = selection.rows;
  /** The chosen people who take this action: the same rule as for one person. */
  const taking = (key: PersonAction['key']): readonly Person[] =>
    chosen.filter((person) => actionsOf(person).some((action) => action.key === key));

  const finish = (outcome: BulkOutcomes): void => {
    selection.clear();
    props.onDone(outcome);
  };
  const each = async (people: readonly Person[], task: (person: Person) => Promise<unknown>): Promise<void> => {
    setBusy(true);
    const outcome = await runForEach(people, task, (person) => person.name, t('users.bulk.noAnswer'));
    setBusy(false);
    finish(outcome);
  };
  const remove = async (): Promise<void> => {
    const people = chosen;
    const yes = await confirm({
      title: t('users.bulk.deleteTitle', { count: people.length }),
      text: t('users.person.deleteText'),
      confirm: t('users.person.delete'),
      danger: true,
    });
    if (yes) await each(people, (person) => api.remove(person.id));
  };
  const giveRole = async (roleId: string): Promise<void> => {
    const people = chosen;
    setAsking(undefined);
    setBusy(true);
    try {
      const answers = await api.assignRole(
        roleId,
        people.map((person) => person.id),
      );
      finish(
        assignmentOutcome(people, answers, {
          escalation: t('users.bulk.roleBeyond'),
          missing: t('users.person.missing'),
          other: t('users.bulk.roleRefused'),
        }),
      );
    } catch (error) {
      const why = error instanceof Error ? error.message : t('users.bulk.noAnswer');
      finish({ done: 0, failed: people.map((person) => ({ name: person.name, message: why })) });
    } finally {
      setBusy(false);
    }
  };

  const disable = taking('disable');
  const enable = taking('enable');
  const invite = taking('invite');
  return (
    <>
      <SelectionBar count={chosen.length} onClear={selection.clear}>
        {enable.length === 0 ? null : (
          <Button disabled={busy} onClick={() => void each(enable, (person) => api.enable(person.id))}>
            {t('users.bulk.enable', { count: enable.length })}
          </Button>
        )}
        {disable.length === 0 ? null : (
          <Button disabled={busy} onClick={() => setAsking('disable')}>
            {t('users.bulk.disable', { count: disable.length })}
          </Button>
        )}
        {invite.length === 0 ? null : (
          <Button disabled={busy} onClick={() => void each(invite, (person) => api.resendInvite(person.id))}>
            {t('users.bulk.invite', { count: invite.length })}
          </Button>
        )}
        {givesRoles && props.roles.length > 0 ? (
          <Button disabled={busy} onClick={() => setAsking('role')}>
            {t('users.bulk.role')}
          </Button>
        ) : null}
        {manages ? (
          <Button danger loading={busy} onClick={() => void remove()}>
            {t('users.bulk.delete', { count: chosen.length })}
          </Button>
        ) : null}
      </SelectionBar>
      <Modal
        open={asking !== undefined}
        title={
          asking === 'role'
            ? t('users.bulk.roleTitle', { count: chosen.length })
            : t('users.bulk.disableTitle', { count: disable.length })
        }
        footer={null}
        destroyOnHidden
        onCancel={() => setAsking(undefined)}
      >
        <Form
          name="bk-bulk"
          layout="vertical"
          requiredMark={false}
          onFinish={(values: { reason?: string; role?: string }) => {
            if (asking === 'role') {
              void giveRole(values.role ?? '');
              return;
            }
            setAsking(undefined);
            void each(disable, (person) => api.disable(person.id, values.reason ?? ''));
          }}
        >
          {asking === 'role' ? (
            <Form.Item label={t('users.filter.role')} name="role" rules={[{ required: true }]}>
              <Select options={props.roles.map((role) => ({ value: role.id, label: role.name }))} />
            </Form.Item>
          ) : (
            <>
              <p>{t('users.person.disableText')}</p>
              <Form.Item label={t('users.person.reason')} name="reason" rules={[{ required: true, max: 500 }]}>
                <Input.TextArea rows={3} autoFocus />
              </Form.Item>
            </>
          )}
          <Flex justify="flex-end" gap="small">
            <Button onClick={() => setAsking(undefined)}>{t('users.cancel')}</Button>
            <Button type="primary" danger={asking !== 'role'} htmlType="submit">
              {asking === 'role' ? t('users.bulk.roleGive') : t('users.person.disable')}
            </Button>
          </Flex>
        </Form>
      </Modal>
    </>
  );
}
