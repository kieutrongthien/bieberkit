/**
 * BieberKit
 *
 * @file        packages/server/src/limits.ts
 * @description The coarse limits of every request (section 13.4, steps 2 and 4): one per client address and one per person or key, counted on the shared counters of the auth limiter (SEC-10).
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

import { createHash } from 'node:crypto';
import type { Limit, limiterOf } from '@bieberkit/auth';
import type { Logger } from '@bieberkit/core';
import type { RateLimiter } from '@bieberkit/http';

/** The counters that Better Auth uses for its own limits, which live in Valkey or the database and so hold across replicas (SEC-10). */
export type Counters = NonNullable<ReturnType<typeof limiterOf>>['storage'];

/** Generous, because many people can sit behind one address of a carrier-grade NAT (section 13.4, step 2). */
export const ADDRESS_LIMIT: Limit = { max: 1200, window: 60 };

/** For one person or one API key, wherever they come from: ten requests a second for a minute (section 13.4, step 4). */
export const PRINCIPAL_LIMIT: Limit = { max: 600, window: 60 };

export interface RequestLimiters {
  readonly address: RateLimiter;
  readonly principal: RateLimiter;
}

/**
 * These limits are a second layer, so a counter store that does not answer lets the request go on and says so in the log: a web role that
 * starts before the migration has made the table, or a Valkey that restarts, must not turn every request into a 500. The limits of sign in
 * (AUTH-06) are Better Auth's own and still fail closed.
 */
function limiter(counters: Counters, prefix: string, rule: Limit, logger: Logger | undefined): RateLimiter {
  return {
    async hit(subject) {
      try {
        // The key is a hash, so the table never holds an address or an id that a person could read from it.
        const result = await counters.consume(`${prefix}${createHash('sha256').update(subject).digest('hex')}`, rule);
        return {
          allowed: result.allowed,
          ...(result.retryAfter === null ? {} : { retryAfterSeconds: result.retryAfter }),
        };
      } catch (error) {
        logger?.error('the counters of the request limit did not answer, so the request goes on', {
          err: error,
          limit: prefix,
        });
        return { allowed: true };
      }
    },
  };
}

/** The two limiters of the pipeline. `site:ip:` is the key that the site has always used, so the counters of a running project carry over. */
export function createRequestLimiters(
  counters: Counters,
  options: { readonly address?: Limit; readonly principal?: Limit; readonly logger?: Logger } = {},
): RequestLimiters {
  return {
    address: limiter(counters, 'site:ip:', options.address ?? ADDRESS_LIMIT, options.logger),
    principal: limiter(counters, 'api:principal:', options.principal ?? PRINCIPAL_LIMIT, options.logger),
  };
}
