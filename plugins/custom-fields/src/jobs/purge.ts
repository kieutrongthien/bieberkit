/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/jobs/purge.ts
 * @description The job that removes the key of an archived definition from the values of every record, and then the definition (CF-06).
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
import { boundOf } from '../services/bound.ts';
import type { PurgeInput } from '../services/types.ts';

export const purgeJob: JobDef<PurgeInput> = defineJob<PurgeInput>({
  name: 'custom-fields.purge',
  input: z.object({ id: z.string(), tenantId: z.string() }),
  attempts: 3,
  async handler(input) {
    await boundOf().runPurge(input);
  },
});
