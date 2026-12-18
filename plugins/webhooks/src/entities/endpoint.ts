/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/entities/endpoint.ts
 * @description The entity of a webhook endpoint: a URL, the events it wants and an encrypted secret that is shown once (WH-01).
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

/**
 * Where a tenant wants events sent. `events` is a JSON list of patterns and `secret` is encrypted and read back only by the delivery job.
 * There are no generated routes: the routes of the plugin are the one way to write, so that the secret is shown once (WH-01).
 */
export const Endpoint: EntityDef<'webhooks.Endpoint'> = defineEntity({
  name: 'webhooks.Endpoint',
  table: 'bk_webhook_endpoints',
  tenant: true,
  fields: {
    id: f.id(),
    name: f.string({ min: 1, max: 100 }),
    url: f.string({ min: 8, max: 2000 }),
    events: f.text({ max: 4000 }),
    secret: f.text({ max: 200 }).encrypted(),
    enabled: f.boolean(),
    createdAt: f.createdAt(),
    updatedAt: f.updatedAt(),
  },
  permissions: {
    read: 'webhooks.read',
    create: 'webhooks.manage',
    update: 'webhooks.manage',
    delete: 'webhooks.manage',
  },
  label: { en: 'Webhook endpoint' },
});
