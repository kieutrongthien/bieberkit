/**
 * cms
 *
 * @file        apps/site/src/site-policy-client.ts
 * @description Reads and validates the published site settings through the generated client.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import type { createClient } from '../../../packages/client/src/index.ts';

export interface SitePolicy {
  readonly maintenance: boolean;
  readonly retryAfter: number;
  readonly notFound: object;
  readonly serverError: object;
  readonly maintenanceMessage: object;
}

function readSitePolicy(value: unknown): SitePolicy | undefined {
  if (typeof value !== 'object' || value === null) return;
  if (!('maintenance' in value) || typeof value.maintenance !== 'boolean') return;
  if (!('retryAfter' in value) || typeof value.retryAfter !== 'number' ||
    !Number.isInteger(value.retryAfter) || value.retryAfter < 1 || value.retryAfter > 86_400) return;
  if (!('notFound' in value) || typeof value.notFound !== 'object' || value.notFound === null) return;
  if (!('serverError' in value) || typeof value.serverError !== 'object' || value.serverError === null) return;
  if (!('maintenanceMessage' in value) || typeof value.maintenanceMessage !== 'object' || value.maintenanceMessage === null) return;
  return {
    maintenance: value.maintenance,
    retryAfter: value.retryAfter,
    notFound: value.notFound,
    serverError: value.serverError,
    maintenanceMessage: value.maintenanceMessage,
  };
}

export async function fetchSitePolicy(client: ReturnType<typeof createClient>): Promise<SitePolicy | undefined> {
  if (!('getSettingsSitePolicy' in client) || typeof client.getSettingsSitePolicy !== 'function') return;
  const response: unknown = await client.getSettingsSitePolicy();
  if (typeof response !== 'object' || response === null || !('data' in response)) return;
  return readSitePolicy(response.data);
}
