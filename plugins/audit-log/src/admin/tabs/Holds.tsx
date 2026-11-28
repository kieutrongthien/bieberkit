/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/tabs/Holds.tsx
 * @description The holds that keep entries of the audit log from being removed: what each keeps, in words, and placing and releasing one (UI-32, AUD-05).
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
  Refusal,
  StatusBadge,
  useAction,
  useCan,
  useConfirm,
  useCursorList,
  useText,
  When,
} from '@bieberkit/admin-antd';
import { Button, Drawer, Flex, Form, Input, Segmented, Select } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { PersonFilter } from '../components/PersonFilter.tsx';
import { HOLDS, readHold } from '../lib/log.ts';
import type { Hold, HoldInput } from '../lib/log.ts';
import { useKinds } from '../lib/useKinds.ts';
import { useLogApi } from '../lib/useLog.ts';
import { useWords } from '../lib/useSentence.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function NewHold(props: { readonly onClose: () => void; readonly placed: () => void }): JSX.Element {
  const t = useText();
  const api = useLogApi();
  const kinds = useKinds();
  const readsPeople = useCan('users.read');
  const { run, busy, failure } = useAction();
  const place = async (values: HoldInput): Promise<void> => {
    if (!(await run(() => api.place(values), t('audit-log.hold.placed')))) return;
    props.placed();
    props.onClose();
  };
  const id = { pattern: UUID, message: t('audit-log.filter.id') };
  return (
    <Drawer open title={t('audit-log.hold.place')} onClose={props.onClose}>
      {failure === undefined ? null : <Refusal error={failure} />}
      <Form<HoldInput> name="bk-hold" layout="vertical" requiredMark={false} onFinish={(values) => void place(values)}>
        <Form.Item label={t('audit-log.column.entity')} name="entity" extra={t('audit-log.hold.help')}>
          <Select allowClear showSearch={{ optionFilterProp: 'label' }} options={[...kinds]} />
        </Form.Item>
        <Form.Item label={t('audit-log.recordId')} name="recordId" rules={[id]}>
          <Input />
        </Form.Item>
        {readsPeople ? (
          <Form.Item label={t('audit-log.hold.person')} name="actorId">
            <PersonFilter label={t('audit-log.hold.person')} />
          </Form.Item>
        ) : (
          <Form.Item label={t('audit-log.actorId')} name="actorId" rules={[id]}>
            <Input />
          </Form.Item>
        )}
        <Form.Item
          label={t('audit-log.reason')}
          name="reason"
          rules={[{ required: true, whitespace: true, max: 1000 }]}
        >
          <Input.TextArea autoSize={{ minRows: 2, maxRows: 6 }} />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={busy}>
          {t('audit-log.hold.place')}
        </Button>
      </Form>
    </Drawer>
  );
}

export function Holds(): JSX.Element {
  const t = useText();
  const api = useLogApi();
  const words = useWords();
  const holds = useCan('audit-log.hold');
  const confirm = useConfirm();
  const { run, busy, failure } = useAction();
  const [status, setStatus] = useState('active');
  const [placing, setPlacing] = useState(false);
  const list = useCursorList<Hold>({ path: HOLDS, query: { pageSize: 20, status }, read: readHold });
  const release = async (hold: Hold): Promise<void> => {
    const asked = {
      title: t('audit-log.hold.releaseAsk', { name: hold.reason }),
      text: t('audit-log.hold.releaseText'),
      confirm: t('audit-log.hold.release'),
      danger: true,
    };
    if (!(await confirm(asked))) return;
    if (await run(() => api.release(hold.id), t('audit-log.hold.releasedNote'))) list.refresh();
  };
  /** What a hold keeps, in words. The ids that narrow it are for the developer, in the tooltip (UI-39). */
  const keeps = (hold: Hold): string =>
    [
      hold.entity === '' ? '' : t('audit-log.hold.kind', { kind: words.kind(hold.entity) }),
      hold.recordId === '' ? '' : t('audit-log.hold.oneRecord'),
      hold.actorId === '' ? '' : t('audit-log.hold.onePerson'),
    ]
      .filter((part) => part !== '')
      .join(', ');
  const place = holds ? (
    <Button type="primary" onClick={() => setPlacing(true)}>
      {t('audit-log.hold.place')}
    </Button>
  ) : undefined;
  return (
    <>
      <Flex gap="small" wrap justify="space-between" style={{ marginBottom: 12 }}>
        <Segmented<string>
          aria-label={t('audit-log.hold.show')}
          value={status}
          onChange={setStatus}
          options={['active', 'released', 'all'].map((value) => ({ value, label: t(`audit-log.hold.${value}`) }))}
        />
        {place}
      </Flex>
      {failure === undefined ? null : <Refusal error={failure} />}
      <DataList<Hold>
        label={t('audit-log.tab.holds')}
        rows={list.rows}
        rowKey={(hold) => hold.id}
        loading={list.loading}
        error={list.error}
        onRetry={list.refresh}
        empty={<EmptyState title={t('audit-log.hold.none')} text={t('audit-log.hold.noneText')} />}
        columns={[
          { key: 'reason', title: t('audit-log.reason'), render: (hold) => hold.reason },
          {
            key: 'what',
            title: t('audit-log.hold.what'),
            render: (hold) => (
              <span title={[hold.entity, hold.recordId, hold.actorId].filter((part) => part !== '').join(' ')}>
                {keeps(hold)}
              </span>
            ),
          },
          { key: 'since', title: t('audit-log.hold.since'), render: (hold) => <When at={hold.createdAt} /> },
          {
            key: 'state',
            title: t('audit-log.hold.state'),
            render: (hold) => (
              <StatusBadge tone={hold.released ? 'neutral' : 'info'}>
                {t(hold.released ? 'audit-log.hold.released' : 'audit-log.hold.active')}
              </StatusBadge>
            ),
          },
        ]}
        {...(holds
          ? {
              actions: (hold: Hold) =>
                hold.released ? null : (
                  <Button
                    size="small"
                    disabled={busy}
                    aria-label={t('audit-log.hold.release.named', { name: hold.reason })}
                    onClick={() => void release(hold)}
                  >
                    {t('audit-log.hold.release')}
                  </Button>
                ),
            }
          : {})}
      />
      <Pager list={list} />
      {placing ? <NewHold onClose={() => setPlacing(false)} placed={list.refresh} /> : null}
    </>
  );
}
