/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/services/bound.ts
 * @description The service that the check of a write and the job of a purge reach, which binds itself when the container makes it (CF-03).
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
import type { CustomFieldsService } from './types.ts';

/**
 * The check of a field is a schema value that an entity holds from the moment it is declared, and the job is declared before the
 * container boots, so the service binds itself when it is made (the way the jobs of the webhooks plugin reach theirs).
 */
export const bound: { current?: CustomFieldsService } = {};

export function boundOf(): CustomFieldsService {
  if (bound.current === undefined) {
    throw new HttpError(
      'CUSTOM_FIELDS_NOT_READY',
      500,
      'A custom field was used before the custom-fields service was made.',
      'Boot the container of the process with the custom-fields plugin, and list the plugin in the project.',
    );
  }
  return bound.current;
}
