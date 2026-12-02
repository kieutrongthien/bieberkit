/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/lib/taxonomy.ts
 * @description Reads taxonomy records and their saved publication choices for the admin.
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

import type { Summary } from './publications.ts';

export interface Term {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly version: number;
  readonly publications: readonly Summary[];
}

const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

function publicationOf(value: unknown): Summary[] {
  if (!record(value)) return [];
  const { publicationId, kind, title } = value;
  if (typeof publicationId !== 'string' || (kind !== 'page' && kind !== 'article')) return [];
  return [{ id: publicationId, kind, ...(typeof title === 'string' ? { title } : {}) }];
}

function termOf(value: unknown): Term | undefined {
  if (!record(value)) return undefined;
  const { id, name, slug, version, publications } = value;
  if (typeof id !== 'string' || typeof name !== 'string' || typeof slug !== 'string' || typeof version !== 'number')
    return undefined;
  return {
    id,
    name,
    slug,
    version,
    publications: Array.isArray(publications) ? publications.flatMap(publicationOf) : [],
  };
}

export function readTerm(response: unknown): Term | undefined {
  return record(response) ? termOf(response['data']) : undefined;
}

export function readTerms(response: unknown): { data: Term[]; total: number } {
  if (!record(response) || !Array.isArray(response['data'])) return { data: [], total: 0 };
  const rows: unknown[] = response['data'];
  const data = rows.map(termOf).filter((row) => row !== undefined);
  return { data, total: typeof response['total'] === 'number' ? response['total'] : data.length };
}
