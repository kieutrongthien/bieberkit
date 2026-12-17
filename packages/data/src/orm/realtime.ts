/**
 * BieberKit
 *
 * @file        packages/data/src/orm/realtime.ts
 * @description The realtime signal that an outbox row makes: a hint that something changed, never the payload (RT-01, ADR 0059).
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

import type { OutboxMessage } from './outbox.ts';

/**
 * What travels to a browser. It holds the name of the event and where to look, and never the payload: the client reads the record
 * again through the API, which applies the rights, the row conditions and the masks of the fields.
 */
export interface RealtimeSignal {
  /** `record`: for whoever may read the entity. `person`: for one person only. */
  readonly kind: 'record' | 'person';
  readonly event: string;
  readonly tenantId?: string;
  readonly entity?: string;
  readonly id?: string;
  readonly version?: number;
  /** Only for `kind: 'person'`. */
  readonly toUser?: string;
}

/**
 * The signal of an outbox row, or `undefined` when the row is for no browser. A row with `realtime.toUser` is a person signal and never a
 * record signal. A row with a record and no target is a record signal. Any other row is silent.
 */
export function signalOf(message: OutboxMessage): RealtimeSignal | undefined {
  const where = {
    ...(message.entity === undefined ? {} : { entity: message.entity }),
    ...(message.recordId === undefined ? {} : { id: message.recordId }),
    ...(message.recordVersion === undefined ? {} : { version: message.recordVersion }),
  };
  const tenant = message.tenantId === undefined ? {} : { tenantId: message.tenantId };
  if (message.realtimeUserId !== undefined) {
    // A person signal names a record only when the row has a whole one: an entity with no id points at nothing.
    const record = message.entity !== undefined && message.recordId !== undefined ? where : {};
    return { kind: 'person', event: message.name, ...tenant, toUser: message.realtimeUserId, ...record };
  }
  if (message.entity === undefined || message.recordId === undefined) return undefined;
  return { kind: 'record', event: message.name, ...tenant, ...where };
}
