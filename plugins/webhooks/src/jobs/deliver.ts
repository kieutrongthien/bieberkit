/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/jobs/deliver.ts
 * @description The job that signs and sends one event to one endpoint, with the schedule of WH-01 and a row for each attempt.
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
import { backoffMs, MAX_ATTEMPTS } from '../services/schedule.ts';
import type { DeliveryInput } from '../services/types.ts';
import { boundOf } from './context.ts';

/** Signs and sends one event to one endpoint, and records the attempt. A failure waits 10 s, doubling, and the eighth leaves it dead (WH-01). */
export const deliverJob: JobDef<DeliveryInput> = defineJob<DeliveryInput>({
  name: 'webhooks.deliver',
  input: z.object({ endpointId: z.string(), eventId: z.string(), event: z.string(), body: z.string() }),
  attempts: MAX_ATTEMPTS,
  backoffMs,
  timeoutMs: 60_000,
  handler: (input, context) =>
    boundOf().deliver(input, { jobId: context.jobId, attempt: context.attempt, signal: context.signal }),
});
