/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/jobs/dispatch.ts
 * @description The job that takes an event of the outbox and queues a delivery for each endpoint of its tenant that wants it (WH-01).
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

import { defineJob } from '@bieberkit/queue';
import type { JobDef } from '@bieberkit/queue';
import * as z from 'zod/mini';
import type { WebhookEvent } from '../services/types.ts';
import { boundOf } from './context.ts';

/** Takes every event of the outbox and queues a delivery for each endpoint of its tenant that wants it. */
export const dispatchJob: JobDef<WebhookEvent> = defineJob<WebhookEvent>({
  name: 'webhooks.dispatch',
  input: z.object({
    id: z.string(),
    name: z.string(),
    tenantId: z.optional(z.string()),
    createdAt: z.string(),
    record: z.nullable(z.object({ entity: z.string(), id: z.string() })),
    data: z.unknown(),
  }),
  attempts: 5,
  async handler(event) {
    await boundOf().dispatch(event);
  },
});
