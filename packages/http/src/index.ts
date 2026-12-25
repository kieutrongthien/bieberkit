/**
 * BieberKit
 *
 * @file        packages/http/src/index.ts
 * @description Public API of @bieberkit/http: the server, the routes and the ports of the pipeline (spec 13).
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

/** npm name of this package. */
export const packageName = '@bieberkit/http';

export { createCsrf, registerCsrfToken } from './csrf.ts';
export type { CsrfProtection } from './csrf.ts';
export { createMemoryIdempotencyStore } from './idempotency.ts';
export type { IdempotencyBegin, IdempotencyStore, MemoryIdempotencyOptions, StoredResponse } from './idempotency.ts';
export { createHttpFetch, HttpFetchError, isBlockedAddress } from './http-fetch.ts';
export type { HttpFetch, HttpFetchInit, HttpFetchOptions, ResolvedAddress } from './http-fetch.ts';
export type { CorsOptions } from './security.ts';
export { authorizationFor } from './authorization.ts';
export type { Authorization } from './authorization.ts';
export { BULK_JOB, createBulkJob, JOBS_PATH, registerJobRoutes } from './bulk-job.ts';
export type { BulkJob, BulkJobOptions } from './bulk-job.ts';
export { MAX_BULK, MAX_BULK_INLINE } from './bulk.ts';
export type { BulkInput, BulkQueue } from './bulk.ts';
export {
  entityRoutes,
  entityWriter,
  pathOf as entityPath,
  registerEntityRoutes,
  permissionOf,
} from './entity-routes.ts';
export type { EntityRoutesContext, EntityWriter } from './entity-routes.ts';
export type { StreamContext, StreamDef, StreamWriter } from './stream.ts';
export { createRealtimeHub } from './realtime.ts';
export type { RealtimeHub, RealtimeHubOptions, RealtimeLimits, RealtimeSource } from './realtime.ts';
export { META_SCHEMA, registerMeta } from './meta.ts';
export { openApiDocument, registerOpenApi } from './openapi.ts';
export type { OpenApiDocument, OpenApiInfo } from './openapi.ts';
export { registerHttp } from './lifecycle.ts';
export type { RegisterHttpOptions } from './lifecycle.ts';
export type {
  AccessAnswer,
  Authenticator,
  Authorizer,
  Principal,
  RateLimiter,
  RateLimitResult,
  RequestInfo,
  TenantResolver,
} from './ports.ts';
export { describeError, HttpError, ValidationFailed } from './problem.ts';
export type { Described, Problem, ProblemContext } from './problem.ts';
export { serveStatic } from './static.ts';
export type { StaticOptions } from './static.ts';
export { defineRoute, METHODS } from './route.ts';
export type { Method, RouteContext, RouteDef, RouteSchema } from './route.ts';
export { createHttpServer, STAGE_NAMES } from './server.ts';
export type {
  HttpEnv,
  HttpServer,
  HttpServerOptions,
  InjectOptions,
  InjectResponse,
  MountDef,
  StageContext,
  StageHook,
  StageName,
  Uncounted,
} from './server.ts';

export {
  compositionRoutes,
  defineFragment,
  purgeSite,
  SITE_PURGE_EVENT,
  SITE_SITEMAP_TAG,
  warmSitemap,
} from './composition.ts';
export type { Fragment, FragmentCache, FragmentInput, FragmentValue } from './composition.ts';
import type { Fragment as ModuleFragment } from './composition.ts';
import type { RouteDef as ModuleRouteDef } from './route.ts';

declare module '@bieberkit/core' {
  interface ModuleContributions {
    /** The routes of the module that no entity makes. They are added to the server with the routes of the entities (MOD-02). */
    routes?: readonly ModuleRouteDef[];
    /** The parts of a public page that the module answers, for the composition endpoints (COMP-01). */
    fragments?: readonly ModuleFragment[];
  }
}
