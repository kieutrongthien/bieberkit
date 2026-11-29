/**
 * BieberKit
 *
 * @file        plugins/media/src/services/options.ts
 * @description What the media service does now: its limits, its copies of pictures and what it records, read from the settings at each use (SET-05).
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

import type { SettingReader } from '@bieberkit/core';
import {
  allowedTypes,
  auditDownloads,
  imageFormat,
  imageWidths,
  maxSizeMb,
  pendingHours,
  tenantQuotaMb,
} from '../settings/library.ts';
import { MB } from './content.ts';
import type { ImageVariants } from './images.ts';
import type { MediaLimits } from './types.ts';

export interface MediaOptions {
  readonly limits: MediaLimits;
  readonly pendingTtlHours: number;
  readonly images: ImageVariants;
  readonly auditDownloads: boolean;
}

/** Read outside a transaction: the settings have a database call of their own. */
export async function mediaOptions(settings: SettingReader): Promise<MediaOptions> {
  const [maxMb, types, quotaMb, hours, widths, format, downloads] = await Promise.all([
    settings.read(maxSizeMb),
    settings.read(allowedTypes),
    settings.read(tenantQuotaMb),
    settings.read(pendingHours),
    settings.read(imageWidths),
    settings.read(imageFormat),
    settings.read(auditDownloads),
  ]);
  return {
    limits: { maxBytes: maxMb * MB, allowedTypes: types, ...(quotaMb === 0 ? {} : { quotaBytes: quotaMb * MB }) },
    pendingTtlHours: hours,
    images: { widths, format },
    auditDownloads: downloads,
  };
}
