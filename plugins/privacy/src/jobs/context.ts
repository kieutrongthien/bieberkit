/**
 * BieberKit
 *
 * @file        plugins/privacy/src/jobs/context.ts
 * @description The services of the privacy jobs: a job is declared before the container boots, so each service binds itself when it is made.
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

import { HttpError } from '@bieberkit/http';
import type { RetentionService } from '../services/retention.ts';
import type { RequestsService } from '../services/types.ts';

export const bound: { requests?: RequestsService; retention?: RetentionService } = {};

const notReady = (what: string): never => {
  throw new HttpError(
    'PRIVACY_NOT_READY',
    500,
    `A privacy job ran before the ${what} service was made.`,
    'Boot the container of the process with the privacy plugin before the worker starts.',
  );
};

export const requestsOf = (): RequestsService => bound.requests ?? notReady('requests');
export const retentionServiceOf = (): RetentionService => bound.retention ?? notReady('retention');
