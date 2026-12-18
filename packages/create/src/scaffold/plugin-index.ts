/**
 * BieberKit
 *
 * @file        packages/create/src/scaffold/plugin-index.ts
 * @description Bundled first-party plugin manifests and environment descriptions generated from plugin packages (PLG-07).
 * @author      Bieber Kieu <kieutrongthien@gmail.com>
 * @generated   pnpm manifests:write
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

import type { PluginIndex } from './templates.ts';

export const BUILTIN_PLUGIN_INDEX: PluginIndex = {
  '@bieberkit/plugin-audit-log': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {},
      conflicts: [],
      env: ['AUDIT_LOG_EXPORT_MAX_ROWS', 'AUDIT_LOG_MIRROR'],
      tables: [],
      routes: [
        'DELETE /api/v1/audit-log/holds/:id',
        'GET /api/v1/audit-log/actions',
        'GET /api/v1/audit-log/entries',
        'GET /api/v1/audit-log/entries/:id',
        'GET /api/v1/audit-log/export',
        'GET /api/v1/audit-log/holds',
        'POST /api/v1/audit-log/holds',
      ],
      permissions: ['audit-log.export', 'audit-log.hold', 'audit-log.read'],
      admin: [],
    },
    envRows: [
      {
        key: 'AUDIT_LOG_EXPORT_MAX_ROWS',
        type: 'int',
        required: false,
        default: '100000',
        secret: false,
        description:
          'The most entries that one export of the audit log holds; a longer one is cut and says so (AUD-03)',
      },
      {
        key: 'AUDIT_LOG_MIRROR',
        type: 'boolean',
        required: false,
        default: 'false',
        secret: false,
        description:
          'Copy every audit entry to the log as one line with audit: true, after commit, for a SIEM (AUD-07)',
      },
    ],
  },
  '@bieberkit/plugin-categories': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {
        '@bieberkit/plugin-pages': '*',
      },
      conflicts: [],
      env: [],
      tables: ['bk_site_categories', 'bk_site_category_publications'],
      routes: [
        'DELETE /api/v1/categories/categories/:id',
        'GET /api/v1/categories/categories',
        'GET /api/v1/categories/categories/:id',
        'PATCH /api/v1/categories/categories/:id',
        'POST /api/v1/categories/categories',
      ],
      permissions: ['categories.manage', 'categories.read'],
      admin: [],
    },
  },
  '@bieberkit/plugin-media': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {},
      conflicts: [],
      env: [
        'MEDIA_ALLOWED_TYPES',
        'MEDIA_AUDIT_DOWNLOADS',
        'MEDIA_IMAGE_FORMAT',
        'MEDIA_IMAGE_WIDTHS',
        'MEDIA_MAX_SIZE_MB',
        'MEDIA_PENDING_TTL_HOURS',
        'MEDIA_TENANT_QUOTA_MB',
      ],
      tables: ['bk_media', 'bk_media_folders'],
      routes: [
        'DELETE /api/v1/media/folders/:id',
        'DELETE /api/v1/media/media/:id',
        'GET /api/v1/media/folders',
        'GET /api/v1/media/limits',
        'GET /api/v1/media/media',
        'GET /api/v1/media/media/:id',
        'GET /api/v1/media/media/:id/content',
        'GET /api/v1/media/media/:id/url',
        'GET /api/v1/media/media/thumbnails',
        'PATCH /api/v1/media/folders/:id',
        'PATCH /api/v1/media/media/:id',
        'POST /api/v1/media/folders',
        'POST /api/v1/media/media',
        'POST /api/v1/media/media/:id/confirm',
        'POST /api/v1/media/media/:id/upload-url',
      ],
      permissions: ['media.manage', 'media.read', 'media.upload'],
      admin: [],
    },
    envRows: [
      {
        key: 'MEDIA_MAX_SIZE_MB',
        type: 'int',
        required: false,
        default: '25',
        secret: false,
        description: 'The largest file, in MB, checked before a signed upload URL is given (MED-07)',
      },
      {
        key: 'MEDIA_ALLOWED_TYPES',
        type: 'custom',
        required: false,
        default:
          'image/jpeg,image/png,image/gif,image/webp,image/avif,application/pdf,text/plain,text/csv,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation',
        secret: false,
        description:
          'The MIME types that may be uploaded (MED-07). Defaults to images, PDF, text, CSV and Office files',
        expected:
          'a comma-separated list of MIME types, each one of image/jpeg, image/png, image/gif, image/webp, image/avif, application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.openxmlformats-officedocument.presentationml.presentation, application/zip, video/mp4, video/webm, audio/mpeg, text/plain, text/csv, application/json',
      },
      {
        key: 'MEDIA_TENANT_QUOTA_MB',
        type: 'int',
        required: false,
        secret: false,
        description: 'The MB of files that one tenant may hold. No quota when unset (MED-07)',
      },
      {
        key: 'MEDIA_PENDING_TTL_HOURS',
        type: 'int',
        required: false,
        default: '24',
        secret: false,
        description: 'Hours that a file may wait for its upload before the prune job deletes it (MED-03)',
      },
      {
        key: 'MEDIA_IMAGE_WIDTHS',
        type: 'custom',
        required: false,
        default: '',
        secret: false,
        description:
          'The widths of the copies of a picture, made after its upload (SEO-08). Empty makes none. Needs the package sharp',
        expected: 'a comma-separated list of at most 8 widths from 16 to 8192',
      },
      {
        key: 'MEDIA_IMAGE_FORMAT',
        type: 'enum',
        required: false,
        default: 'webp',
        secret: false,
        description: 'The format of the copies of a picture',
        values: ['webp', 'avif'],
      },
      {
        key: 'MEDIA_AUDIT_DOWNLOADS',
        type: 'boolean',
        required: false,
        default: 'false',
        secret: false,
        description: 'Record in the audit log each read of a private file (OPS-04)',
      },
    ],
  },
  '@bieberkit/plugin-menus': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {},
      conflicts: [],
      env: [],
      tables: ['bk_site_menus'],
      routes: ['GET /api/v1/menus/main/:locale', 'PUT /api/v1/menus/main/:locale'],
      permissions: ['menus.manage', 'menus.read'],
      admin: [],
    },
  },
  '@bieberkit/plugin-notifications': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {},
      conflicts: [],
      env: ['NOTIFICATIONS_RETENTION_DAYS'],
      tables: ['bk_notification_preferences', 'bk_notifications'],
      routes: [
        'DELETE /api/v1/notifications/me/:id',
        'GET /api/v1/notifications/me',
        'GET /api/v1/notifications/me/preferences',
        'GET /api/v1/notifications/me/unread-count',
        'POST /api/v1/notifications/me/:id/read',
        'POST /api/v1/notifications/me/read-all',
        'POST /api/v1/notifications/send',
        'PUT /api/v1/notifications/me/preferences',
      ],
      permissions: ['notifications.manage', 'notifications.read', 'notifications.send'],
      admin: [],
    },
    envRows: [
      {
        key: 'NOTIFICATIONS_RETENTION_DAYS',
        type: 'int',
        required: false,
        default: '90',
        secret: false,
        description: 'Days that a read notification is kept before the prune job deletes it (NTF-05)',
      },
    ],
  },
  '@bieberkit/plugin-pages': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {
        '@bieberkit/plugin-redirects': '*',
      },
      conflicts: [],
      env: [],
      tables: ['bk_site_public_comments', 'bk_site_publication_locales', 'bk_site_publications'],
      routes: [
        'DELETE /api/v1/pages/publications/:id/comments/:locale/:comment',
        'GET /api/v1/pages/preview',
        'GET /api/v1/pages/publications',
        'GET /api/v1/pages/publications/:id',
        'GET /api/v1/pages/publications/:id/comments/:locale',
        'GET /api/v1/pages/publications/:id/drafts/:locale',
        'GET /api/v1/pages/sections/:slug',
        'POST /api/v1/pages/publications',
        'POST /api/v1/pages/publications/:id/comments/:locale',
        'POST /api/v1/pages/publications/:id/preview/:locale',
        'POST /api/v1/pages/publications/:id/publish/:locale',
        'PUT /api/v1/pages/publications/:id/drafts/:locale',
      ],
      permissions: ['pages.manage', 'pages.publish', 'pages.read'],
      admin: [],
    },
  },
  '@bieberkit/plugin-privacy': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {},
      conflicts: [],
      env: [],
      tables: ['bk_privacy_consents'],
      routes: ['GET /api/v1/privacy/consent', 'POST /api/v1/privacy/consent'],
      permissions: [],
      admin: [],
    },
  },
  '@bieberkit/plugin-redirects': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {},
      conflicts: [],
      env: [],
      tables: ['bk_site_redirects'],
      routes: [
        'DELETE /api/v1/redirects/rules',
        'GET /api/v1/redirects/lookup',
        'GET /api/v1/redirects/rules',
        'PUT /api/v1/redirects/rules',
      ],
      permissions: ['redirects.manage', 'redirects.read'],
      admin: [],
    },
  },
  '@bieberkit/plugin-roles': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {},
      conflicts: [],
      env: [],
      tables: [],
      routes: [
        'DELETE /api/v1/roles/roles/:id',
        'GET /api/v1/roles/permissions',
        'GET /api/v1/roles/roles',
        'GET /api/v1/roles/roles/:id',
        'GET /api/v1/roles/roles/:id/members',
        'PATCH /api/v1/roles/roles/:id',
        'POST /api/v1/roles/roles',
        'POST /api/v1/roles/roles/:id/assign',
        'POST /api/v1/roles/roles/:id/duplicate',
        'POST /api/v1/roles/roles/:id/revoke',
      ],
      permissions: ['roles.manage', 'roles.read'],
      admin: [],
    },
  },
  '@bieberkit/plugin-seo': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {
        '@bieberkit/plugin-pages': '*',
      },
      conflicts: [],
      env: [],
      tables: ['bk_site_seo_metadata'],
      routes: ['GET /api/v1/seo/meta/:locale/:slug', 'PUT /api/v1/seo/meta/:locale/:slug'],
      permissions: ['seo.manage', 'seo.read'],
      admin: [],
    },
  },
  '@bieberkit/plugin-settings': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {},
      conflicts: [],
      env: [],
      tables: ['bk_settings'],
      routes: [
        'DELETE /api/v1/settings/settings/:key',
        'GET /api/v1/settings/export',
        'GET /api/v1/settings/look',
        'GET /api/v1/settings/public',
        'GET /api/v1/settings/settings',
        'GET /api/v1/settings/settings/:key',
        'GET /api/v1/settings/site-policy',
        'GET /api/v1/settings/system',
        'POST /api/v1/settings/import',
        'POST /api/v1/settings/system/test-mail',
        'PUT /api/v1/settings/settings/:key',
      ],
      permissions: ['settings.manage', 'settings.read', 'settings.system'],
      admin: [],
    },
  },
  '@bieberkit/plugin-tags': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {
        '@bieberkit/plugin-pages': '*',
      },
      conflicts: [],
      env: [],
      tables: ['bk_site_tag_publications', 'bk_site_tags'],
      routes: [
        'DELETE /api/v1/tags/tags/:id',
        'GET /api/v1/tags/tags',
        'GET /api/v1/tags/tags/:id',
        'PATCH /api/v1/tags/tags/:id',
        'POST /api/v1/tags/tags',
      ],
      permissions: ['tags.manage', 'tags.read'],
      admin: [],
    },
  },
  '@bieberkit/plugin-theme': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {},
      conflicts: [],
      env: [],
      tables: [],
      routes: [],
      permissions: [],
      admin: [],
    },
  },
  '@bieberkit/plugin-users': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {
        '@bieberkit/plugin-roles': '*',
      },
      conflicts: [],
      env: ['USERS_ADMIN_EMAIL', 'USERS_ADMIN_PASSWORD', 'USERS_IMPORT_INVITES_PER_MINUTE', 'USERS_INVITE_TTL_DAYS'],
      tables: [],
      routes: [
        'DELETE /api/v1/users/users/:id',
        'DELETE /api/v1/users/users/:id/sessions',
        'DELETE /api/v1/users/users/:id/sessions/:sessionId',
        'GET /api/v1/users/me',
        'GET /api/v1/users/users',
        'GET /api/v1/users/users/:id',
        'GET /api/v1/users/users/:id/permissions',
        'GET /api/v1/users/users/:id/sessions',
        'PATCH /api/v1/users/me',
        'PATCH /api/v1/users/users/:id',
        'POST /api/v1/users/users',
        'POST /api/v1/users/users/:id/disable',
        'POST /api/v1/users/users/:id/enable',
        'POST /api/v1/users/users/:id/mfa/reset',
        'POST /api/v1/users/users/:id/resend-invite',
        'POST /api/v1/users/users/:id/reset-password',
        'PUT /api/v1/users/users/:id/groups',
      ],
      permissions: [
        'users.manage',
        'users.override-external',
        'users.read',
        'users.reset-mfa',
        'users.revoke-sessions',
      ],
      admin: [],
    },
    envRows: [
      {
        key: 'USERS_ADMIN_EMAIL',
        type: 'string',
        required: false,
        default: 'admin@example.com',
        secret: false,
        description: 'Email of the administrator that the seed makes',
      },
      {
        key: 'USERS_ADMIN_PASSWORD',
        type: 'string',
        required: false,
        secret: true,
        description: 'Password of the administrator that the seed makes. Without it the seed makes no account',
      },
      {
        key: 'USERS_INVITE_TTL_DAYS',
        type: 'int',
        required: false,
        default: '7',
        secret: false,
        description: 'Days that an invitation link lives (USR-10)',
      },
      {
        key: 'USERS_IMPORT_INVITES_PER_MINUTE',
        type: 'int',
        required: false,
        default: '30',
        secret: false,
        description: 'Most invitations of imported people that are sent in a minute (IO-06)',
      },
    ],
  },
  '@bieberkit/plugin-webhooks': {
    version: '0.6.1',
    manifest: {
      core: '*',
      dialects: ['mysql', 'postgres', 'sqlite'],
      requires: {},
      conflicts: [],
      env: ['WEBHOOKS_ALLOW_HOSTS', 'WEBHOOKS_TIMEOUT_MS'],
      tables: ['bk_webhook_deliveries', 'bk_webhook_endpoints'],
      routes: [
        'DELETE /api/v1/webhooks/endpoints/:id',
        'GET /api/v1/webhooks/deliveries',
        'GET /api/v1/webhooks/endpoints',
        'GET /api/v1/webhooks/endpoints/:id',
        'PATCH /api/v1/webhooks/endpoints/:id',
        'POST /api/v1/webhooks/endpoints',
        'POST /api/v1/webhooks/endpoints/:id/rotate-secret',
      ],
      permissions: ['webhooks.manage', 'webhooks.read'],
      admin: [],
    },
    envRows: [
      {
        key: 'WEBHOOKS_ALLOW_HOSTS',
        type: 'custom',
        required: false,
        default: '',
        secret: false,
        description:
          'Hosts, addresses and ranges that endpoints may call although they are private, and hosts that may be called over http (WH-02)',
        expected: 'a comma-separated list of host names, addresses and ranges',
      },
      {
        key: 'WEBHOOKS_TIMEOUT_MS',
        type: 'int',
        required: false,
        default: '15000',
        secret: false,
        description: 'Milliseconds that one call to an endpoint may take, before it is a failed attempt (WH-04)',
      },
    ],
  },
};
