/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/index.ts
 * @description The webhooks plugin: endpoints and a delivery log in each tenant, a job that matches every event to its endpoints and a job that signs and sends it (WH-01 to WH-03).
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
import { createHttpFetch } from '@bieberkit/http';
import pkg from '../package.json' with { type: 'json' };
import { Delivery } from './entities/delivery.ts';
import { Endpoint } from './entities/endpoint.ts';
import { subscriptions } from './events/subscriptions.ts';
import { bound } from './jobs/context.ts';
import { deliverJob } from './jobs/deliver.ts';
import { dispatchJob } from './jobs/dispatch.ts';
import { pruneJob } from './jobs/prune.ts';
import { routes } from './routes/index.ts';
import { createWebhooksService } from './services/webhooks.ts';
import type { WebhooksService } from './services/types.ts';
import { webhookSettings } from './settings/deliveries.ts';
export { Delivery } from './entities/delivery.ts';
export { Endpoint } from './entities/endpoint.ts';
export { deliverJob } from './jobs/deliver.ts';
export { dispatchJob } from './jobs/dispatch.ts';
export { pruneJob } from './jobs/prune.ts';
export { matchesEvent, isEventPattern } from './services/patterns.ts';
export { backoffMs, MAX_ATTEMPTS } from './services/schedule.ts';
export { signBody, verifySignature, SIGNATURE_TOLERANCE_SECONDS } from './services/signature.ts';
export type { SignInput, VerifyInput } from './services/signature.ts';
export type {
  DeliveryPage,
  DeliveryView,
  EndpointChanges,
  EndpointPage,
  EndpointView,
  EndpointWithSecret,
  NewEndpoint,
  WebhookEvent,
  WebhooksService,
} from './services/types.ts';

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    /** The endpoints of a tenant and the delivery of events to them (WH-01). */
    webhooks: WebhooksService;
  }
}

const hostList = (text: string): readonly string[] | undefined => {
  const hosts = text
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter((host) => host !== '');
  return hosts.every((host) => /^[a-z0-9]([a-z0-9.:/-]*[a-z0-9])?$/.test(host)) ? hosts : undefined;
};

const plugin: PluginDef = definePlugin({
  name: '@bieberkit/plugin-webhooks',
  version: pkg.version,
  core: '*',
  dialects: ['postgres', 'mysql', 'sqlite'],
  env: {
    WEBHOOKS_ALLOW_HOSTS: env
      .custom<readonly string[]>('a comma-separated list of host names, addresses and ranges', (text) => {
        const hosts = hostList(text);
        return hosts === undefined ? undefined : { value: hosts };
      })
      .default([])
      .describe(
        'Hosts, addresses and ranges that endpoints may call although they are private, and hosts that may be called over http (WH-02)',
      ),
    WEBHOOKS_TIMEOUT_MS: env
      .int({ min: 100, max: 60_000 })
      .default(15_000)
      .describe('Milliseconds that one call to an endpoint may take, before it is a failed attempt (WH-04)'),
    WEBHOOKS_RETENTION_DAYS: env
      .int({ min: 1, max: 3650 })
      .default(30)
      .describe('Days that the log of deliveries is kept before the prune job deletes it (WH-05)'),
  },
  permissions: ['webhooks.read', 'webhooks.manage'],
  entities: [Endpoint, Delivery],
  routes,
  settings: webhookSettings,
  jobs: [dispatchJob, deliverJob, pruneJob],
  subscriptions,
  schedules: [{ job: pruneJob, cron: '23 4 * * *' }],
  services: {
    webhooks: {
      scope: 'singleton',
      deps: ['database', 'queue', 'pluginEnv', 'settingReader'],
      create(services) {
        const allowed = services.pluginEnv['WEBHOOKS_ALLOW_HOSTS'];
        const hosts = Array.isArray(allowed) ? allowed.filter((host): host is string => typeof host === 'string') : [];
        const timeout = services.pluginEnv['WEBHOOKS_TIMEOUT_MS'];
        const service = createWebhooksService({
          db: services.database,
          queue: services.queue,
          fetch: createHttpFetch({ allow: hosts, timeoutMs: typeof timeout === 'number' ? timeout : 15_000 }),
          plainHosts: hosts,
          deliverJob,
          settings: services.settingReader,
        });
        bound.current = service;
        return service;
      },
    },
  },
});

export default plugin;
