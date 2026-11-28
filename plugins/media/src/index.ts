/**
 * BieberKit
 *
 * @file        plugins/media/src/index.ts
 * @description The media plugin: files of a tenant in the storage, with signed uploads, read URLs, folders, limits and deletion after commit (S-01, S-02, MED-01 to MED-08).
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

import { definePlugin, env } from '@bieberkit/core';
import type { PluginDef } from '@bieberkit/core';
import type { MediaService } from './services/types.ts';
import pkg from '../package.json' with { type: 'json' };
import { DEFAULT_TYPES } from '@bieberkit/storage';
import { numberOf, typesOf } from './services/limits.ts';
import { DEFAULT_ALLOWED_TYPES, mediaType } from './services/content.ts';
import { Media } from './entities/media.ts';
import { Folder } from './entities/folder.ts';
import { routes } from './routes/index.ts';
import { deleteObjectJob } from './jobs/delete-object.ts';
import { prunePendingJob } from './jobs/prune-pending.ts';
import { resizeJob } from './jobs/resize.ts';
import { subscriptions } from './events/subscriptions.ts';
import { createMediaService } from './services/media.ts';
export { Folder } from './entities/folder.ts';
export { Media } from './entities/media.ts';
export { DEFAULT_ALLOWED_TYPES, kindOf, pathOf } from './services/content.ts';
export { deleteObjectJob } from './jobs/delete-object.ts';
export { prunePendingJob } from './jobs/prune-pending.ts';
export { resizeJob } from './jobs/resize.ts';
export type { FolderView, MediaLimits, MediaService, MediaUsage, MediaView } from './services/types.ts';

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    /** The files of the tenant of the request (MED-01 to MED-08). */
    media: MediaService;
  }
}

const MB = 1024 * 1024;

/** The types whose content the storage can tell from the bytes of a file (S-02). */
const CHECKED_TYPES: readonly string[] = [
  ...new Set(Object.values(DEFAULT_TYPES).map((rule) => mediaType(rule.contentType))),
];

/** The test app hands values over as they were given, so a list that is not one counts as none. */
const widthsOf = (value: unknown): readonly number[] =>
  Array.isArray(value) ? value.filter((width): width is number => typeof width === 'number') : [];

const plugin: PluginDef = definePlugin({
  name: '@bieberkit/plugin-media',
  version: pkg.version,
  core: '*',
  dialects: ['postgres', 'mysql', 'sqlite'],
  env: {
    MEDIA_MAX_SIZE_MB: env
      .int({ min: 1, max: 5120 })
      .default(25)
      .describe('The largest file, in MB, checked before a signed upload URL is given (MED-07)'),
    MEDIA_ALLOWED_TYPES: env
      .custom<readonly string[]>(
        `a comma-separated list of MIME types, each one of ${CHECKED_TYPES.join(', ')}`,
        (text) => {
          // A type that the storage cannot check would be refused at the upload: it is said at start (S-02). SVG and HTML run script,
          // so the storage has no rule for them on purpose.
          const types = typesOf(text);
          return types.length > 0 && types.every((type) => CHECKED_TYPES.includes(type)) ? { value: types } : undefined;
        },
      )
      .default(DEFAULT_ALLOWED_TYPES)
      .describe('The MIME types that may be uploaded (MED-07). Defaults to images, PDF, text, CSV and Office files'),
    MEDIA_TENANT_QUOTA_MB: env
      .int({ min: 1 })
      .optional()
      .describe('The MB of files that one tenant may hold. No quota when unset (MED-07)'),
    MEDIA_PENDING_TTL_HOURS: env
      .int({ min: 1, max: 8760 })
      .default(24)
      .describe('Hours that a file may wait for its upload before the prune job deletes it (MED-03)'),
    MEDIA_IMAGE_WIDTHS: env
      .custom<readonly number[]>('a comma-separated list of at most 8 widths from 16 to 8192', (text) => {
        const widths = text
          .split(',')
          .map((width) => width.trim())
          .filter((width) => width !== '')
          .map(Number);
        const fits = widths.every((width) => Number.isInteger(width) && width >= 16 && width <= 8192);
        return fits && widths.length <= 8 ? { value: widths } : undefined;
      })
      .default([])
      .describe(
        'The widths of the copies of a picture, made after its upload (SEO-08). Empty makes none. Needs the package sharp',
      ),
    MEDIA_IMAGE_FORMAT: env.enum(['webp', 'avif']).default('webp').describe('The format of the copies of a picture'),
    MEDIA_AUDIT_DOWNLOADS: env
      .boolean()
      .default(false)
      .describe('Write media.file.downloaded to the audit log when a private file is read (OPS-04)'),
  },
  permissions: ['media.read', 'media.upload', 'media.manage'],
  entities: [Media, Folder],
  routes,
  jobs: [deleteObjectJob, prunePendingJob, resizeJob],
  subscriptions,
  schedules: [{ job: prunePendingJob, cron: '41 * * * *' }],
  services: {
    media: {
      scope: 'singleton',
      deps: ['database', 'storage', 'pluginEnv'],
      create: (services) => {
        const values = services.pluginEnv;
        const quota = numberOf(values['MEDIA_TENANT_QUOTA_MB'], undefined);
        return createMediaService({
          db: services.database,
          storage: services.storage,
          limits: {
            maxBytes: (numberOf(values['MEDIA_MAX_SIZE_MB'], 25) ?? 25) * MB,
            allowedTypes: typesOf(values['MEDIA_ALLOWED_TYPES']),
            ...(quota === undefined ? {} : { quotaBytes: quota * MB }),
          },
          pendingTtlHours: numberOf(values['MEDIA_PENDING_TTL_HOURS'], 24) ?? 24,
          auditDownloads: values['MEDIA_AUDIT_DOWNLOADS'] === true,
          images: {
            widths: widthsOf(values['MEDIA_IMAGE_WIDTHS']),
            format: values['MEDIA_IMAGE_FORMAT'] === 'avif' ? 'avif' : 'webp',
          },
        });
      },
    },
  },
});

export default plugin;
