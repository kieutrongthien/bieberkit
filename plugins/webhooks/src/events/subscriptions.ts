/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/events/subscriptions.ts
 * @description The subscription of the webhooks plugin to every event of the outbox, which starts the dispatch job (WH-01, ADR 0062).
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

import type { QueueSubscription } from '@bieberkit/queue';
import { dispatchJob } from '../jobs/dispatch.ts';
import type { WebhookEvent } from '../services/types.ts';

/** Every event of the outbox goes to the dispatch job, next to the jobs that other plugins have for it (Q-06, ADR 0062). */
export const subscriptions: readonly QueueSubscription[] = [
  {
    event: '*',
    job: dispatchJob,
    map: (message): WebhookEvent => ({
      id: message.id,
      name: message.name,
      ...(message.tenantId === undefined ? {} : { tenantId: message.tenantId }),
      createdAt: message.createdAt.toISOString(),
      record:
        message.entity === undefined || message.recordId === undefined
          ? null
          : { entity: message.entity, id: message.recordId },
      data: message.payload,
    }),
  },
];
