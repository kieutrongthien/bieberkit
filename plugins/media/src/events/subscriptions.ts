/**
 * BieberKit
 *
 * @file        plugins/media/src/events/subscriptions.ts
 * @description Which job answers which event of the media library.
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
import { CONFIRMED_EVENT, DELETED_EVENT } from './names.ts';
import { deleteObjectJob } from '../jobs/delete-object.ts';
import { resizeJob } from '../jobs/resize.ts';

export const subscriptions: readonly QueueSubscription[] = [
  { event: DELETED_EVENT, job: deleteObjectJob },
  { event: CONFIRMED_EVENT, job: resizeJob },
];
