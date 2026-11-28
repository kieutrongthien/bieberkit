/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/tabs/RoleMembers.tsx
 * @description The members of a role, and giving and taking it for several people, with the answer for each (ROL-04, ROL-07, ROL-09, UI-28).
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
  DataList,
  EmptyState,
  Pager,
  PersonCell,
  Refusal,
  useAction,
  useCan,
  useCursorList,
  useText,
} from '@bieberkit/admin-antd';
import { Alert, Button, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { PeoplePicker } from '../components/PeoplePicker.tsx';
import { readPerson, ROLES } from '../lib/roles.ts';
import type { MemberResult, PersonRef, Role } from '../lib/roles.ts';
import { useRolesApi } from '../lib/useRoles.ts';

export function RoleMembers(props: { readonly role: Role; readonly refresh: () => void }): JSX.Element {
  const { role, refresh } = props;
  const t = useText();
  const api = useRolesApi();
  const manages = useCan('roles.manage');
  const { run, busy, failure } = useAction();
  const [results, setResults] = useState<readonly MemberResult[]>([]);
  const [names, setNames] = useState<ReadonlyMap<string, string>>(new Map());
  const [form] = Form.useForm<{ people?: string[]; group?: string }>();
  const list = useCursorList<PersonRef>({
    path: `${ROLES}/${role.id}/members`,
    query: { pageSize: 20 },
    read: readPerson,
  });
  const change = async (task: () => Promise<readonly MemberResult[]>): Promise<void> => {
    const done = await run(async () => setResults(await task()));
    if (!done) return;
    list.refresh();
    refresh();
  };
  /** The words of a reason or of a warning, or nothing for one that has no words: no code is shown (UI-39). */
  const wordsOf = (key: string): string => {
    const found = t(key);
    return found === key ? '' : found;
  };
  const nameOf = (id: string): string => names.get(id) ?? list.rows.find((person) => person.id === id)?.name ?? id;
  return (
    <>
      {failure === undefined ? null : <Refusal error={failure} />}
      {results.length === 0 ? null : (
        <Alert
          type={
            results.some((entry) => entry.result === 'refused' || entry.result === 'not_found') ? 'warning' : 'success'
          }
          style={{ marginBottom: 16 }}
          title={t('roles.results')}
          description={
            <ul>
              {results.map((entry) => (
                <li key={entry.userId}>
                  {`${nameOf(entry.userId)}: ${t(`roles.result.${entry.result}`)}`}
                  {entry.code === undefined ? '' : `, ${wordsOf(`roles.refused.${entry.code}`)}`}
                  {entry.warning === undefined ? '' : `. ${wordsOf(`roles.warning.${entry.warning}`)}`}
                </li>
              ))}
            </ul>
          }
        />
      )}
      {manages ? (
        <Form
          form={form}
          name="bk-give-role"
          layout="vertical"
          requiredMark={false}
          style={{ maxWidth: 520, marginBottom: 24 }}
          onFinish={(values) => {
            form.resetFields();
            void change(() => api.assign(role.id, values.people ?? [], values.group));
          }}
        >
          <Form.Item label={t('roles.give.people')} name="people" rules={[{ required: true }]}>
            <PeoplePicker
              onFound={(found) =>
                setNames((known) => new Map([...known, ...found.map((person) => [person.id, person.name] as const)]))
              }
            />
          </Form.Item>
          <Form.Item label={t('roles.give.group')} name="group" extra={t('roles.give.groupHelp')}>
            <Input maxLength={120} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={busy}>
            {t('roles.give')}
          </Button>
        </Form>
      ) : null}
      <Typography.Title level={2} className="bk-section-heading">
        {t('roles.members')}
      </Typography.Title>
      <DataList<PersonRef>
        label={t('roles.members')}
        rows={list.rows}
        rowKey={(person) => person.id}
        loading={list.loading}
        error={list.error}
        onRetry={list.refresh}
        empty={<EmptyState title={t('roles.noMembers')} text={t('roles.noMembersText')} />}
        columns={[
          {
            key: 'name',
            title: t('roles.column.person'),
            render: (person) => <PersonCell name={person.name} secondary={person.email} />,
          },
        ]}
        {...(manages
          ? {
              actions: (person: PersonRef) => (
                <Button
                  size="small"
                  disabled={busy}
                  aria-label={t('roles.take.named', { name: person.name })}
                  onClick={() => void change(() => api.revoke(role.id, [person.id]))}
                >
                  {t('roles.take')}
                </Button>
              ),
            }
          : {})}
      />
      <Pager list={list} />
    </>
  );
}
