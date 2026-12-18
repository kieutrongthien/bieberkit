/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/services/records.ts
 * @description Small helpers over the entity manager for the services of the webhooks plugin: the class of an entity and a read of a column.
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

import type { runInTransaction } from '@bieberkit/data/orm';

export type EntityManager = Parameters<Parameters<typeof runInTransaction>[1]>[0];

export type Row = Record<string, unknown>;

/** The class that the ORM made for an entity, from its metadata. */
export const classOf = (em: EntityManager, name: string): abstract new (...args: never[]) => Row =>
  em.getMetadata().getByClassName(name).class;

export const read = (row: unknown, name: string): unknown => Reflect.get(Object(row), name);
