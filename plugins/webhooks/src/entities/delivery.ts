/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/entities/delivery.ts
 * @description The entity of the delivery log: one row for each attempt to send one event to one endpoint (WH-01).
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

import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';

export const DELIVERY_STATUSES: readonly string[] = ['success', 'failed', 'dead'];

/** One attempt to deliver one event to one endpoint: the log of WH-01. The job writes it and nothing reads a secret from it. */
export const Delivery: EntityDef<'webhooks.Delivery'> = defineEntity({
  name: 'webhooks.Delivery',
  table: 'bk_webhook_deliveries',
  tenant: true,
  fields: {
    id: f.id(),
    endpointId: f.string({ min: 36, max: 36 }).index(),
    eventId: f.string({ min: 1, max: 64 }),
    event: f.string({ min: 1, max: 200 }),
    attempt: f.int({ min: 1, max: 100 }),
    status: f.oneOf(DELIVERY_STATUSES),
    statusCode: f.int({ min: 100, max: 599 }).optional(),
    durationMs: f.int({ min: 0 }),
    error: f.text({ max: 500 }).optional(),
    createdAt: f.createdAt(),
  },
  permissions: { read: 'webhooks.read' },
  label: { en: 'Webhook delivery' },
});
