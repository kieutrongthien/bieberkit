<!--
  BieberKit

  @file        packages/http/api/index.api.md
  @description API report of @bieberkit/http: its public surface, checked in CI and reviewed in pull requests.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @generated   pnpm api:update
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# API report: @bieberkit/http

Generated from the built declaration files by `pnpm api:update`. Do not edit by hand. A change here is a change to the public API and needs a changeset (spec section 22.3).

```ts
import { BkError, ErrorReporter, Lifecycle, Logger, Metrics, ServiceRegistry, Tracer } from "@bieberkit/core";
import { Database, OrmSchema, RealtimeSignal, emitEvent, runInUnitOfWork } from "@bieberkit/data/orm";
import { EntityDef, JsonSchema } from "@bieberkit/data/schema";
import { JobDef, Queue } from "@bieberkit/queue";
import { ValidationIssue } from "@bieberkit/data/build";
interface StoredResponse {
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
}
type IdempotencyBegin = {
  readonly state: "new";
} | {
  readonly state: "replay";
  readonly response: StoredResponse;
} | {
  readonly state: "mismatch";
} | {
  readonly state: "busy";
};
interface IdempotencyStore {
  begin(key: string, fingerprint: string): Promise<IdempotencyBegin>;
  complete(key: string, response: StoredResponse): Promise<void>;
  abandon(key: string): Promise<void>;
}
interface MemoryIdempotencyOptions {
  readonly ttlMs?: number;
  readonly now?: () => number;
}
export declare function createMemoryIdempotencyStore(options?: MemoryIdempotencyOptions): IdempotencyStore & {
  readonly size: number;
};
interface CorsOptions {
  readonly origins: readonly string[];
  readonly credentials?: boolean;
  readonly maxAgeSeconds?: number;
}
interface Principal {
  readonly id: string;
  readonly kind: "user" | "apiKey" | "service";
  readonly via?: "cookie" | "token";
  readonly sessionId?: string;
  readonly mfa?: boolean;
  readonly mfaEnrolBy?: string;
  readonly mfaForAll?: true;
  readonly grants?: readonly string[];
  readonly tenantId?: string;
}
interface RequestInfo {
  readonly method: string;
  readonly path: string;
  readonly headers: Readonly<Record<string, string | string[] | undefined>>;
  readonly ip: string;
}
interface Authenticator {
  authenticate(request: RequestInfo): Promise<Principal | undefined>;
}
interface TenantResolver {
  resolve(request: RequestInfo, principal: Principal | undefined): Promise<string | undefined>;
}
interface AccessAnswer {
  readonly allowed: boolean;
  readonly reason?: "no-permission" | "unsupported-condition";
  readonly scope?: Readonly<Record<string, unknown>>;
  readonly readable?: ReadonlySet<string>;
  readonly writable?: ReadonlySet<string>;
}
interface Authorizer {
  can(principal: Principal, permission: string, request: RequestInfo): Promise<boolean>;
  access?(principal: Principal, entity: string, action: string, request: RequestInfo): Promise<AccessAnswer>;
  allows?(principal: Principal, entity: string, action: string, row: Readonly<Record<string, unknown>>, request: RequestInfo): Promise<boolean>;
}
interface RateLimitResult {
  readonly allowed: boolean;
  readonly retryAfterSeconds?: number;
}
interface RateLimiter {
  hit(key: string): Promise<RateLimitResult>;
}
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export declare const METHODS: readonly Method[];
interface RouteSchema {
  readonly params?: JsonSchema;
  readonly query?: JsonSchema;
  readonly body?: JsonSchema;
  readonly response: Readonly<Record<number, JsonSchema>>;
}
interface RouteContext {
  readonly params: Readonly<Record<string, unknown>>;
  readonly query: Readonly<Record<string, unknown>>;
  readonly body: unknown;
  readonly headers: Readonly<Record<string, string | string[] | undefined>>;
  readonly ip?: string;
  readonly principal: Principal | undefined;
  readonly tenantId: string | undefined;
  readonly requestId: string;
  readonly traceId: string;
  readonly log: Logger;
  readonly services: ServiceRegistry;
  status(code: number): void;
  header(name: string, value: string): void;
  can(permission: string): Promise<boolean>;
  access(entity: string, action: string): Promise<AccessAnswer>;
  allows(entity: string, action: string, row: Readonly<Record<string, unknown>>): Promise<boolean>;
}
interface RouteDef {
  readonly method: Method;
  readonly url: string;
  readonly permission?: string;
  readonly public?: true;
  readonly schema: RouteSchema;
  readonly requiresIfMatch?: true;
  readonly idempotent?: true;
  readonly deprecated?: {
    readonly since?: string;
    readonly sunset?: string;
    readonly link?: string;
  };
  readonly cache?: {
    readonly sMaxAge: number;
    readonly staleWhileRevalidate?: number;
    readonly tags?: readonly string[];
  };
  handler(ctx: RouteContext): unknown;
}
export declare function defineRoute(route: RouteDef): RouteDef;
interface StreamWriter {
  write(chunk: string): boolean;
  end(): void;
  readonly closed: Promise<void>;
}
interface StreamContext {
  readonly principal: Principal | undefined;
  readonly tenantId: string | undefined;
  readonly request: RequestInfo;
  readonly requestId: string;
  readonly signal: AbortSignal;
  open(headers?: Readonly<Record<string, string>>): StreamWriter;
}
interface StreamDef {
  readonly url: string;
  handler(context: StreamContext): void | Promise<void>;
}
interface HttpEnv {
  readonly APP_ENV: "development" | "test" | "production";
  readonly APP_PORT: number;
  readonly TRUST_PROXY: boolean | number;
  readonly SITE_SERVICE_TOKEN?: string | undefined;
  readonly API_DOCS_PUBLIC: boolean;
}
export declare const STAGE_NAMES: readonly ["afterAuth", "beforeHandler", "afterHandler", "onResponse"];
type StageName = (typeof STAGE_NAMES)[number];
interface StageContext {
  readonly method: string;
  readonly path: string;
  readonly principal: Principal | undefined;
  readonly tenantId: string | undefined;
  readonly requestId: string;
  readonly traceId: string;
  readonly result?: unknown;
  readonly status?: number;
  readonly code?: string;
  readonly details?: Readonly<Record<string, unknown>>;
}
type StageHook = (context: StageContext) => void | Promise<void>;
type Uncounted = (request: {
  readonly method: string;
  readonly url: URL;
}) => Promise<boolean>;
interface MountDef {
  readonly prefix: string;
  readonly bytes?: {
    readonly limit: number;
    readonly timeoutMs?: number;
  };
  readonly uncounted?: Uncounted;
  readonly handler: (request: Request) => Promise<Response>;
}
interface HttpServerOptions {
  readonly logger?: Logger;
  readonly authenticator?: Authenticator;
  readonly tenantResolver?: TenantResolver;
  readonly authorizer?: Authorizer;
  readonly ipLimiter?: RateLimiter;
  readonly userLimiter?: RateLimiter;
  readonly bodyLimit?: number;
  readonly requestTimeoutMs?: number;
  readonly keepAliveTimeoutMs?: number;
  readonly headers?: Readonly<Record<string, string | false>>;
  readonly cors?: CorsOptions;
  readonly csrf?: CsrfProtection;
  readonly idempotencyStore?: IdempotencyStore;
  readonly errorReporter?: ErrorReporter;
  readonly tracer?: Tracer;
  readonly metrics?: Metrics;
  readonly services?: ServiceRegistry;
}
interface InjectOptions {
  readonly method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";
  readonly url: string;
  readonly headers?: Record<string, string>;
  readonly payload?: string | object;
  readonly remoteAddress?: string;
}
interface InjectResponse {
  readonly statusCode: number;
  readonly headers: Record<string, string | string[] | number | undefined>;
  readonly body: string;
}
interface HttpServer {
  route(route: RouteDef): void;
  mount(mount: MountDef): void;
  stream(def: StreamDef): void;
  fallback(handler: (request: Request) => Promise<Response | undefined>, uncounted?: Uncounted): void;
  stage(name: StageName, hook: StageHook): void;
  inject(request: InjectOptions): Promise<InjectResponse>;
  listen(options?: {
    port?: number;
    host?: string;
  }): Promise<{
    address: string;
    port: number;
  }>;
  markReady(): void;
  stop(options?: {
    drainMs?: number;
    timeoutMs?: number;
  }): Promise<{
    timedOut: boolean;
  }>;
  readonly settings: Readonly<{
    bodyLimit: number;
    requestTimeoutMs: number;
    keepAliveTimeoutMs: number;
  }>;
  routes(): readonly RouteDef[];
  readonly docsPublic: boolean;
  readonly csrf: CsrfProtection | undefined;
}
export declare function createHttpServer(env: HttpEnv, options?: HttpServerOptions): HttpServer;
interface CsrfProtection {
  issue(sessionId: string): string;
  verify(token: string, sessionId: string): boolean;
}
export declare function createCsrf(secret: string): CsrfProtection;
export declare function registerCsrfToken(server: HttpServer): void;
export declare class HttpFetchError extends BkError {}
export declare function isBlockedAddress(address: string): boolean;
interface ResolvedAddress {
  readonly address: string;
  readonly family: 4 | 6;
}
interface HttpFetchOptions {
  readonly allow?: readonly string[];
  readonly connectTimeoutMs?: number;
  readonly timeoutMs?: number;
  readonly retries?: number;
  readonly backoffMs?: number;
  readonly maxRedirects?: number;
  readonly maxResponseBytes?: number;
  readonly failureThreshold?: number;
  readonly openMs?: number;
  readonly lookup?: (host: string) => Promise<readonly ResolvedAddress[]>;
  readonly now?: () => number;
}
interface HttpFetchInit {
  readonly method?: string;
  readonly headers?: Record<string, string> | Headers | [string, string][];
  readonly body?: string | Uint8Array;
  readonly redirect?: "follow" | "manual" | "error";
  readonly signal?: AbortSignal;
}
interface HttpFetch {
  fetch(input: string | URL, init?: HttpFetchInit): Promise<Response>;
}
export declare function createHttpFetch(options?: HttpFetchOptions): HttpFetch;
interface Authorization {
  can(permission: string): Promise<boolean>;
  allows(entity: string, action: string, row: Readonly<Record<string, unknown>>): Promise<boolean>;
  access(entity: string, action: string): Promise<AccessAnswer>;
}
export declare function authorizationFor(authorizer: Authorizer | undefined, principal: Principal | undefined, info: RequestInfo): Authorization;
interface BulkInput {
  readonly entity: string;
  readonly body: Readonly<Record<string, unknown>>;
  readonly principal: Principal | undefined;
}
interface BulkQueue {
  enqueue(input: BulkInput): Promise<{
    readonly id: string;
    readonly location: string;
  }>;
}
export declare const MAX_BULK_INLINE: number;
export declare const MAX_BULK: number;
export declare const BULK_JOB = "http.bulk";
export declare const JOBS_PATH = "/api/v1/_jobs";
interface BulkJobOptions {
  readonly db: Database;
  readonly schemas: readonly OrmSchema[];
  readonly authorizer?: Authorizer;
}
interface BulkJob {
  readonly job: JobDef<BulkInput>;
  over(queue: Queue): BulkQueue;
}
export declare function createBulkJob(options: BulkJobOptions): BulkJob;
export declare function registerJobRoutes(server: HttpServer, options: {
  readonly queue: Queue;
}): void;
type Row = Record<string, unknown>;
type EntityManager = Parameters<Parameters<typeof runInUnitOfWork>[1]>[0];
interface EntityRoutesContext {
  readonly db: Database;
  readonly schemas: readonly OrmSchema[];
  readonly bulk?: BulkQueue;
  readonly background?: true;
  readonly signal?: AbortSignal;
}
interface EntityWriter {
  prepare(ctx: RouteContext, mode: "create" | "update", body: Readonly<Record<string, unknown>>): Promise<Row>;
  find(ctx: RouteContext, em: EntityManager, field: string, value: unknown): Promise<{
    readonly id: string;
    readonly version: number;
  } | undefined>;
  create(ctx: RouteContext, em: EntityManager, body: Row): Promise<string>;
  update(ctx: RouteContext, em: EntityManager, id: string, version: number, body: Row): Promise<void>;
}
declare function pathOf(def: EntityDef<string>): string;
export declare function permissionOf(def: EntityDef<string>, action: "read" | "create" | "update" | "delete"): string;
export declare function entityRoutes(schema: OrmSchema, context: EntityRoutesContext): RouteDef[];
export declare function entityWriter(schema: OrmSchema, context: EntityRoutesContext): EntityWriter;
export declare function registerEntityRoutes(server: HttpServer, schemas: readonly OrmSchema[], options: {
  db: Database;
  bulk?: BulkQueue;
}): void;
interface RealtimeSource {
  subscribe(onSignal: (signal: RealtimeSignal) => void, onLost: () => void): Promise<() => Promise<void>>;
}
interface RealtimeLimits {
  readonly perPerson?: number;
  readonly perProcess?: number;
  readonly queued?: number;
  readonly coalesceMs?: number;
  readonly heartbeatMs?: number;
}
interface RealtimeHubOptions {
  readonly source: RealtimeSource | undefined;
  readonly authorizer: Authorizer;
  readonly authenticator?: Authenticator;
  readonly defaultTenant?: () => string | undefined;
  readonly limits?: RealtimeLimits;
  readonly now?: () => number;
  readonly random?: () => number;
  readonly logger?: Logger;
}
interface RealtimeHub {
  mount(server: Pick<HttpServer, "stream">): void;
  readonly ready: Promise<void>;
  closeStreams(): void;
  readonly streams: number;
  close(): Promise<void>;
}
export declare function createRealtimeHub(options: RealtimeHubOptions): RealtimeHub;
export declare const META_SCHEMA: JsonSchema;
export declare function registerMeta(server: HttpServer, entities: readonly EntityDef<string>[], options?: {
  readonly permissions?: readonly string[];
  readonly realtime?: boolean;
}): void;
interface OpenApiInfo {
  readonly title: string;
  readonly version: string;
}
type OpenApiDocument = Record<string, unknown>;
export declare function openApiDocument(routes: readonly RouteDef[], info: OpenApiInfo): OpenApiDocument;
export declare function registerOpenApi(server: HttpServer, info: OpenApiInfo): void;
interface RegisterHttpOptions {
  readonly host?: string;
  readonly port?: number;
  readonly drainMs?: number;
  readonly timeoutMs?: number;
}
export declare function registerHttp(lifecycle: Lifecycle, server: HttpServer, options?: RegisterHttpOptions): void;
export declare class HttpError extends BkError {
  readonly headers: Readonly<Record<string, string>>;
  readonly extensions: Readonly<Record<string, unknown>>;
  constructor(code: string, status: number, message: string, fix: string, headers?: Readonly<Record<string, string>>, cause?: unknown, extensions?: Readonly<Record<string, unknown>>);
}
export declare class ValidationFailed extends HttpError {
  readonly errors: readonly {
    readonly path: string;
    readonly code: string;
    readonly message: string;
  }[];
  readonly issues: readonly ValidationIssue[];
  constructor(issues: readonly ValidationIssue[]);
}
interface Problem {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly detail: string;
  readonly code: string;
  readonly traceId: string;
  readonly instance: string;
  readonly fix?: string;
  readonly errors?: readonly {
    readonly path: string;
    readonly code: string;
    readonly message: string;
  }[];
  readonly [extension: string]: unknown;
}
interface ProblemContext {
  readonly traceId: string;
  readonly instance: string;
  readonly showFix: boolean;
}
interface Described {
  readonly problem: Problem;
  readonly headers: Readonly<Record<string, string>>;
  readonly bug: boolean;
  readonly source: unknown;
}
export declare function describeError(error: unknown, context: ProblemContext): Described;
interface StaticOptions {
  readonly prefix: string;
  readonly host?: string;
  readonly directory: string;
  readonly policy: string;
  readonly retained?: string;
  readonly fallback?: string | false;
  readonly transformPage?: (html: string) => string;
}
export declare function serveStatic(server: HttpServer, options: StaticOptions): void;
type FragmentValue = null | boolean | number | string | readonly FragmentValue[] | {
  readonly [key: string]: FragmentValue;
};
interface FragmentInput {
  readonly slug: string | undefined;
  readonly locale: string | undefined;
}
interface Fragment {
  readonly name: string;
  readonly on: "page" | "layout" | "sitemap";
  readonly primary?: true;
  tags(input: FragmentInput): readonly string[];
  load(input: FragmentInput, services: ServiceRegistry): Promise<FragmentValue | undefined>;
  readonly ttlSeconds?: number;
}
interface FragmentCache {
  remember(key: string, tags: readonly string[], ttlMs: number, load: () => Promise<FragmentValue>): Promise<FragmentValue>;
}
export declare const SITE_PURGE_EVENT = "site.purge";
export declare const SITE_SITEMAP_TAG = "site:sitemap";
export declare function purgeSite(em: Parameters<typeof emitEvent>[0], tags: readonly string[]): void;
export declare function defineFragment(fragment: Fragment): Fragment;
export declare function warmSitemap(fragments: readonly Fragment[], cache: FragmentCache, services: ServiceRegistry): Promise<void>;
export declare function compositionRoutes(options: {
  readonly fragments: readonly Fragment[];
  readonly cache: FragmentCache;
}): readonly RouteDef[];
export declare const packageName = "@bieberkit/http";
declare module "@bieberkit/core" {
  interface ModuleContributions {
    routes?: readonly RouteDef[];
    fragments?: readonly Fragment[];
  }
}
export { type AccessAnswer, type Authenticator, type Authorization, type Authorizer, type BulkInput, type BulkJob, type BulkJobOptions, type BulkQueue, type CorsOptions, type CsrfProtection, type Described, type EntityRoutesContext, type EntityWriter, type Fragment, type FragmentCache, type FragmentInput, type FragmentValue, type HttpEnv, type HttpFetch, type HttpFetchInit, type HttpFetchOptions, type HttpServer, type HttpServerOptions, type IdempotencyBegin, type IdempotencyStore, type InjectOptions, type InjectResponse, type MemoryIdempotencyOptions, type Method, type MountDef, type OpenApiDocument, type OpenApiInfo, type Principal, type Problem, type ProblemContext, type RateLimitResult, type RateLimiter, type RealtimeHub, type RealtimeHubOptions, type RealtimeLimits, type RealtimeSource, type RegisterHttpOptions, type RequestInfo, type ResolvedAddress, type RouteContext, type RouteDef, type RouteSchema, type StageContext, type StageHook, type StageName, type StaticOptions, type StoredResponse, type StreamContext, type StreamDef, type StreamWriter, type TenantResolver, type Uncounted, pathOf as entityPath };
```
