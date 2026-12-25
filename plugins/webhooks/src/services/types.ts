/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/services/types.ts
 * @description The types of the webhooks service: endpoints, the delivery log and the events and inputs of the two jobs (WH-01).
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

export interface EndpointView {
  readonly id: string;
  readonly name: string;
  readonly url: string;
  readonly events: readonly string[];
  readonly enabled: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** The answer that makes an endpoint or changes its secret: the only time that the secret is seen. */
export interface EndpointWithSecret extends EndpointView {
  readonly secret: string;
}

export interface NewEndpoint {
  readonly name: string;
  readonly url: string;
  readonly events: readonly string[];
  readonly enabled?: boolean;
}

export interface EndpointChanges {
  readonly name?: string;
  readonly url?: string;
  readonly events?: readonly string[];
  readonly enabled?: boolean;
}

export interface DeliveryView {
  readonly id: string;
  readonly endpointId: string;
  readonly eventId: string;
  readonly event: string;
  readonly attempt: number;
  readonly status: string;
  readonly statusCode: number | null;
  readonly durationMs: number;
  readonly error: string | null;
  readonly createdAt: string;
}

export interface EndpointPage {
  readonly data: readonly EndpointView[];
  readonly pageSize: number;
  readonly nextCursor: string | null;
}

export interface DeliveryPage {
  readonly data: readonly DeliveryView[];
  readonly pageSize: number;
  readonly nextCursor: string | null;
}

/** An event of the outbox, as the dispatch job gets it. */
export interface WebhookEvent {
  readonly id: string;
  readonly name: string;
  readonly tenantId?: string | undefined;
  readonly createdAt: string;
  readonly record: { readonly entity: string; readonly id: string } | null;
  readonly data: unknown;
}

/** What the delivery job gets: the exact body that is signed and sent. */
export interface DeliveryInput {
  readonly endpointId: string;
  readonly eventId: string;
  readonly event: string;
  readonly body: string;
}

export interface WebhooksService {
  create(input: NewEndpoint): Promise<EndpointWithSecret>;
  /** One page of the endpoints, the newest first: at most `limit` of them, 100 when it is left out. */
  endpoints(query?: { limit?: number; cursor?: string }): Promise<EndpointPage>;
  /**
   * The newest 100 endpoints.
   * @deprecated Use `endpoints`, which says when there are more.
   */
  list(): Promise<readonly EndpointView[]>;
  get(id: string): Promise<EndpointView>;
  update(id: string, changes: EndpointChanges): Promise<EndpointView>;
  rotateSecret(id: string): Promise<EndpointWithSecret>;
  remove(id: string): Promise<void>;
  deliveries(query: { endpointId?: string; limit?: number; cursor?: string }): Promise<DeliveryPage>;
  /** Queues a delivery for each enabled endpoint of the tenant of the event that has a pattern that matches. Answers how many. */
  dispatch(event: WebhookEvent): Promise<number>;
  /** One attempt. A failed one is recorded and thrown, so that the queue waits and tries again. */
  deliver(
    input: DeliveryInput,
    run: { readonly jobId: string; readonly attempt: number; readonly signal?: AbortSignal },
  ): Promise<void>;
  /** Deletes, in every tenant, the attempts that are older than the retention, and answers how many (WH-05). */
  prune(signal?: AbortSignal): Promise<number>;
}
