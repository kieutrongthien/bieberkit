/**
 * BieberKit
 *
 * @file        plugins/privacy/src/jobs/access.ts
 * @description The job that writes the file of an access request: the rows of a person, with the fields that the officer may read (PDP-03).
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
import type { AccessInput } from '../services/types.ts';
import { requestsOf } from './context.ts';

export const accessJob: JobDef<AccessInput> = defineJob<AccessInput>({
  name: 'privacy.request.access',
  input: z.object({
    id: z.string(),
    readable: z.array(z.object({ entity: z.string(), fields: z.array(z.string()) })),
    unreadable: z.array(z.string()),
  }),
  attempts: 3,
  handler: (input) => requestsOf().runAccess(input),
});
