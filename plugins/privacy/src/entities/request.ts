/**
 * BieberKit
 *
 * @file        plugins/privacy/src/entities/request.ts
 * @description The data subject request: what a person asked about their data, who it is about, how far it got and when it is due (PDP-03).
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
 * A request of a person about their data. There are no generated routes: the routes of the plugin are the one way to move it, so that
 * a request cannot skip a state and a deletion anonymizes in the transaction that completes it. `result` is a JSON text with what the
 * answer lists (entities left out, records held by a legal hold), and `fileKey` is the file of an access request.
 * The subject is personal data itself, so the request is anonymized five years after it was made.
 */
export const Request: EntityDef<'privacy.Request'> = defineEntity({
  name: 'privacy.Request',
  table: 'bk_privacy_requests',
  tenant: true,
  fields: {
    id: f.id(),
    kind: f.oneOf(['access', 'correction', 'deletion']),
    subject: f.string({ min: 1, max: 254 }).pii(),
    status: f.oneOf(['open', 'in_progress', 'completed', 'rejected']),
    dueAt: f.dateTime(),
    completedAt: f.dateTime().optional(),
    note: f.text({ max: 2000 }).optional(),
    fileKey: f.string({ max: 300 }).optional(),
    result: f.text({ max: 20_000 }).optional(),
    createdAt: f.createdAt(),
    updatedAt: f.updatedAt(),
  },
  permissions: {
    read: 'privacy.requests.read',
    create: 'privacy.requests.manage',
    update: 'privacy.requests.manage',
    delete: 'privacy.requests.manage',
  },
  retention: { after: '5 years', from: 'createdAt', action: 'anonymize' },
  label: { en: 'Privacy request' },
});
