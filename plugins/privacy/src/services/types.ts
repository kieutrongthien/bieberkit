/**
 * BieberKit
 *
 * @file        plugins/privacy/src/services/types.ts
 * @description The types of the privacy request service: what a request looks like to a caller, and what an access export is told.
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

export type RequestKind = 'access' | 'correction' | 'deletion';
export type RequestStatus = 'open' | 'in_progress' | 'completed' | 'rejected';

export interface RequestView {
  readonly id: string;
  readonly version: number;
  readonly kind: RequestKind;
  readonly subject: string;
  readonly status: RequestStatus;
  readonly dueAt: string;
  readonly completedAt: string | null;
  readonly note: string | null;
  /** A signed URL of the file of an access request, for a short time. */
  readonly file: string | null;
  /** The entities with personal data and no `subjectField`, which an access request leaves out. */
  readonly unmatched: readonly string[];
  /** The entities that the person who asked may not read, which an access request leaves out. */
  readonly unreadable: readonly string[];
  /** The records that a deletion spared because a legal hold keeps them. */
  readonly held: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface NewRequest {
  readonly kind: RequestKind;
  readonly subject: string;
}

/** What the person who asked may read of one entity, worked out when the request is made. */
export interface ReadableEntity {
  readonly entity: string;
  readonly fields: readonly string[];
}

export interface AccessInput {
  readonly id: string;
  readonly readable: readonly ReadableEntity[];
  readonly unreadable: readonly string[];
}

export interface RequestsService {
  list(): Promise<RequestView[]>;
  get(id: string): Promise<RequestView>;
  /** Makes a request. An access request starts its export. `readable` is what the caller may read, for that export. */
  create(input: NewRequest, access: Omit<AccessInput, 'id'>): Promise<RequestView>;
  start(id: string): Promise<RequestView>;
  complete(id: string): Promise<RequestView>;
  reject(id: string, note: string): Promise<RequestView>;
  /** The export of an access request. The job calls it. */
  runAccess(input: AccessInput): Promise<void>;
}
