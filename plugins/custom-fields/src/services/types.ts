/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/services/types.ts
 * @description The types of the custom-fields service: definitions, the problems of a value and the page of records that a filter finds (CF-02, CF-03, CF-05).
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

import type { AccessAnswer } from '@bieberkit/http';

export type FieldType = 'text' | 'number' | 'date' | 'boolean' | 'select';

export interface DefinitionView {
  readonly id: string;
  readonly entity: string;
  readonly key: string;
  readonly label: Readonly<Record<string, string>>;
  readonly type: FieldType;
  readonly options: readonly string[] | null;
  readonly required: boolean;
  readonly position: number;
  readonly archived: boolean;
  readonly version: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface NewDefinition {
  readonly entity: string;
  readonly key: string;
  readonly label: Readonly<Record<string, string>>;
  readonly type: FieldType;
  readonly options?: readonly string[];
  readonly required?: boolean;
  readonly position?: number;
}

/** What may change after a definition is made: the key and the type never do, because values were written under them. */
export interface DefinitionChanges {
  readonly label?: Readonly<Record<string, string>>;
  readonly options?: readonly string[];
  readonly required?: boolean;
  readonly position?: number;
}

/** One refusal of a value: the key that it is about, and what is wrong. */
export interface ValueProblem {
  readonly key: string;
  readonly message: string;
}

export interface RecordsQuery {
  readonly entity: string;
  /** One equality for each key, as the client wrote the value. */
  readonly filters: readonly { readonly key: string; readonly value: string }[];
  readonly access: AccessAnswer;
  readonly pageSize: number;
  readonly cursor?: string;
}

export interface RecordsPage {
  readonly rows: readonly Record<string, unknown>[];
  readonly limit: number;
  readonly nextCursor: string | null;
}

export interface PurgeInput {
  readonly id: string;
  readonly tenantId: string;
}

export interface CustomFieldsService {
  /** The definitions of an entity in the tenant, by position. Archived ones only when asked. */
  list(entity: string, options?: { readonly includeArchived?: boolean }): Promise<readonly DefinitionView[]>;
  create(input: NewDefinition): Promise<DefinitionView>;
  update(id: string, version: number, changes: DefinitionChanges): Promise<DefinitionView>;
  /** Archives a definition: the stored values stay (CF-06). */
  archive(id: string, version: number): Promise<void>;
  /** Queues the purge of an archived definition. */
  requestPurge(id: string): Promise<void>;
  /** The work of the purge job. `batch` is how many records a transaction changes. */
  runPurge(input: PurgeInput, options?: { readonly batch?: number }): Promise<void>;
  /** The problems of the values that a write carries for an entity, against the definitions of the tenant (CF-03). */
  problems(entity: string, values: Readonly<Record<string, unknown>>): Promise<readonly ValueProblem[]>;
  /** Whether the entity opted in with `customFields`. */
  optedIn(entity: string): boolean;
  records(query: RecordsQuery, options?: { readonly widest?: number }): Promise<RecordsPage>;
}
