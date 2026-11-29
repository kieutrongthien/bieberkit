/**
 * BieberKit
 *
 * @file        packages/server/src/system-runtime.ts
 * @description What a booted server gives its system service: the checks of its database, cache, storage and mail, and the address of a person (CFG-05).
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

import { AuthUser, limitActor } from '@bieberkit/auth';
import { coreEnv, mergeEnv } from '@bieberkit/core';
import type { Container, CoreEnv, SystemService } from '@bieberkit/core';
import { isUuid } from '@bieberkit/data';
import { runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { adminLocation, hasAdmin } from './admin.ts';
import { coreVersion, envOwnersOf } from './project.ts';
import type { Project } from './project.ts';
import { createSystemService } from './system.ts';

interface Runtime {
  readonly project: Project;
  readonly env: CoreEnv;
  readonly extra: Readonly<Record<string, unknown>>;
  readonly db: Database;
  readonly roles: readonly string[];
  readonly secrets: readonly string[];
}

/** Registers `system`. It is made after the framework services that it asks. */
export function registerSystemService(container: Container, runtime: Runtime): void {
  const { project, env, extra, db } = runtime;
  const startedAt = new Date().toISOString();
  container.register('system', {
    scope: 'singleton',
    deps: ['mail', 'cache', 'storage'],
    create: (services): SystemService => {
      const admin = adminLocation(env.APP_URL, env.ADMIN_URL);
      return createSystemService({
        application: {
          name: project.config.name,
          version: coreVersion(),
          environment: env.APP_ENV,
          url: env.APP_URL,
          ...(hasAdmin(project.root) ? { adminUrl: `${admin.origin}${admin.prefix}` } : {}),
          node: process.version,
          roles: runtime.roles,
          startedAt,
        },
        plugins: project.plugins.map(({ def }) => ({
          name: def.name,
          version: def.version,
          permissions: def.permissions,
        })),
        schema: mergeEnv([{ name: 'core', schema: coreEnv }, ...envOwnersOf(project)]),
        values: { ...env, ...extra },
        drivers: {
          database: db.dialect,
          cache: env.CACHE_DRIVER,
          queue: env.QUEUE_DRIVER,
          storage: env.STORAGE_DISK,
          mail: env.MAIL_DRIVER,
        },
        checks: {
          database: async () => {
            await db.fork().getConnection().execute('select 1');
          },
          cache: async () => {
            await services.cache.get('bk-system:check');
          },
          storage: async () => {
            await services.storage.exists('private/bk-system-check');
          },
          mail: () => services.mail.verify(),
        },
        secrets: runtime.secrets,
        sendMail: async (to) => {
          await services.mail.sendNow({
            to,
            subject: `Test mail of ${project.config.name}`,
            text: 'This mail was sent from the admin to check that the mail of the application works.',
          });
        },
        emailOf: async (userId) => {
          if (!isUuid(userId)) return undefined;
          const user = await runInUnitOfWork(db, (em) => em.findOne(AuthUser, { id: userId, deletedAt: null }));
          return user?.email;
        },
        limit: (userId) =>
          limitActor(db, { action: 'system.test-mail', actorId: userId, rule: { window: 600, max: 5 } }),
      });
    },
  });
}
