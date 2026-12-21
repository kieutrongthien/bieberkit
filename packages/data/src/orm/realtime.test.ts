/**
 * BieberKit
 *
 * @file        packages/data/src/orm/realtime.test.ts
 * @description Tests of the realtime signal that an outbox row makes: a hint with no payload, for a record or for a person (RT-01).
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

import { describe, expect, it } from 'vitest';
import type { OutboxMessage } from './outbox.ts';
import { signalOf } from './realtime.ts';

const TENANT = '0191a2b3-0000-7000-8000-000000000001';
const RECORD = '0191a2b3-0000-7000-8000-000000000003';
const PERSON = '0191a2b3-0000-7000-8000-000000000004';

function message(extra: Partial<OutboxMessage>): OutboxMessage {
  return {
    id: '0191a2b3-0000-7000-8000-000000000009',
    jobId: 'ob-0191a2b3-0000-7000-8000-000000000009',
    name: 'crm.deal.won',
    version: 1,
    payload: { secret: 'must not travel' },
    createdAt: new Date(0),
    ...extra,
  };
}

describe('RT-01 the signal of an outbox row', () => {
  it('RT-01 a row with a record is a record signal that holds no payload', () => {
    const signal = signalOf(message({ tenantId: TENANT, entity: 'crm.Deal', recordId: RECORD, recordVersion: 7 }));
    expect(signal).toEqual({
      kind: 'record',
      event: 'crm.deal.won',
      tenantId: TENANT,
      entity: 'crm.Deal',
      id: RECORD,
      version: 7,
    });
    expect(JSON.stringify(signal)).not.toContain('must not travel');
  });

  it('RT-01 a record signal of a row with no tenant has no tenantId', () => {
    const signal = signalOf(message({ entity: 'crm.Deal', recordId: RECORD }));
    expect(signal?.kind).toBe('record');
    expect(signal).not.toHaveProperty('tenantId');
  });

  it('RT-01 a row with realtime.toUser is a person signal and never a record signal, even when it has a record', () => {
    const signal = signalOf(
      message({
        name: 'notifications.created',
        tenantId: TENANT,
        entity: 'notifications.Notification',
        recordId: RECORD,
        recordVersion: 1,
        realtimeUserId: PERSON,
      }),
    );
    expect(signal).toEqual({
      kind: 'person',
      event: 'notifications.created',
      tenantId: TENANT,
      toUser: PERSON,
      entity: 'notifications.Notification',
      id: RECORD,
      version: 1,
    });
  });

  it('RT-01 a person signal with no record has no entity, id or version', () => {
    const signal = signalOf(message({ realtimeUserId: PERSON }));
    expect(signal).toEqual({ kind: 'person', event: 'crm.deal.won', toUser: PERSON });
  });

  it('RT-01 a row with neither a record nor a target is no signal', () => {
    expect(signalOf(message({}))).toBeUndefined();
    // An entity with no id is not a record either.
    expect(signalOf(message({ entity: 'crm.Deal' }))).toBeUndefined();
  });
});
