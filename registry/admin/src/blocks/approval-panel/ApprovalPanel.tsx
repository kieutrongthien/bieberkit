/**
 * BieberKit
 *
 * @file        registry/admin/src/blocks/approval-panel/ApprovalPanel.tsx
 * @description A tab of a record that shows its state and the moves that the person may make, asking for a reason before a move that needs one (UI-09, UI-35 slot 5, MOD-06).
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

import { Refusal, StatusBadge, useAction, useAdminClient, useText } from '@bieberkit/admin-antd';
import type { RecordTabProps } from '@bieberkit/admin-antd';
import { stateKeyOf, transitionsFor } from '@bieberkit/admin-core';
import type { MetaTransition } from '@bieberkit/admin-core';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Flex, Input, Modal, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { askedKeys, inputOf, missingKeys, toneOf } from './decision.ts';

/** The words for a state or a move: the text of the project when it has one, and the name as the server says it when it does not. */
function wordFor(text: (key: string) => string, kind: 'state' | 'move', name: string): string {
  const key = `app.approvalPanel.${kind}.${name}`;
  const found = text(key);
  return found === key ? name : found;
}

interface ButtonsProps {
  readonly moves: readonly MetaTransition[];
  readonly busy: boolean;
  readonly label: (name: string) => string;
  readonly onChoose: (move: MetaTransition) => void;
}

/** The buttons of the moves. They read nothing, so that a project can draw them its own way. */
export function DecisionButtons(props: ButtonsProps): JSX.Element {
  return (
    <Flex gap={8} wrap>
      {props.moves.map((move) => {
        const tone = toneOf(move.name);
        return (
          <Button
            key={move.name}
            type={tone === 'primary' ? 'primary' : 'default'}
            danger={tone === 'danger'}
            disabled={props.busy}
            onClick={() => props.onChoose(move)}
          >
            {props.label(move.name)}
          </Button>
        );
      })}
    </Flex>
  );
}

export default function ApprovalPanel(props: RecordTabProps): JSX.Element {
  const text = useText();
  const client = useAdminClient();
  const queries = useQueryClient();
  const action = useAction();
  const [asking, setAsking] = useState<MetaTransition | undefined>(undefined);
  const [values, setValues] = useState<Record<string, string>>({});
  const row = props.row;
  const stateKey = stateKeyOf(props.entity);
  const current = row === undefined || stateKey === undefined ? undefined : row[stateKey];
  const moves = row === undefined ? [] : transitionsFor(props.entity, row);
  const keys = asking === undefined ? [] : askedKeys(asking);

  async function move(transition: MetaTransition, body: Record<string, string> | undefined): Promise<void> {
    if (row === undefined) return;
    const version = typeof row['version'] === 'number' ? row['version'] : 0;
    const done = await action.run(
      () => client.transition(props.entity, props.id, transition.name, version, body),
      text('app.approvalPanel.done'),
    );
    if (done) {
      setAsking(undefined);
      setValues({});
      // The record, its list and the totals are read again: the state that they show is no longer the one that is there.
      await queries.invalidateQueries();
    }
  }

  function choose(transition: MetaTransition): void {
    action.clear();
    if (askedKeys(transition).length === 0) void move(transition, undefined);
    else setAsking(transition);
  }

  return (
    <Flex vertical gap={16}>
      <Flex gap={8} align="center">
        <Typography.Text strong>{text('app.approvalPanel.state')}</Typography.Text>
        <StatusBadge tone={current === 'approved' ? 'success' : current === 'rejected' ? 'danger' : 'info'}>
          {typeof current === 'string' ? wordFor(text, 'state', current) : '-'}
        </StatusBadge>
      </Flex>
      {moves.length === 0 ? (
        <Typography.Text type="secondary">{text('app.approvalPanel.nothing')}</Typography.Text>
      ) : (
        <DecisionButtons
          moves={moves}
          busy={action.busy}
          label={(name) => wordFor(text, 'move', name)}
          onChoose={choose}
        />
      )}
      {asking === undefined && action.failure !== undefined ? <Refusal error={action.failure} /> : null}
      <Modal
        open={asking !== undefined}
        title={asking === undefined ? '' : wordFor(text, 'move', asking.name)}
        okText={text('app.approvalPanel.confirm')}
        cancelText={text('app.approvalPanel.cancel')}
        okButtonProps={{ danger: asking !== undefined && toneOf(asking.name) === 'danger', loading: action.busy }}
        okType="primary"
        onCancel={() => {
          setAsking(undefined);
          action.clear();
        }}
        onOk={() => {
          if (asking === undefined || missingKeys(keys, values).length > 0) return;
          void move(asking, inputOf(keys, values));
        }}
      >
        <Flex vertical gap={12}>
          {keys.map((key) => (
            <label key={key}>
              <Typography.Text>{wordFor(text, 'move', `${asking?.name ?? ''}.${key}`)}</Typography.Text>
              <Input.TextArea
                rows={3}
                value={values[key] ?? ''}
                {...((values[key] ?? '') !== '' && (values[key] ?? '').trim() === ''
                  ? { status: 'error' as const }
                  : {})}
                onChange={(event) => setValues({ ...values, [key]: event.target.value })}
              />
            </label>
          ))}
          {action.failure !== undefined ? <Refusal error={action.failure} /> : null}
        </Flex>
      </Modal>
    </Flex>
  );
}
