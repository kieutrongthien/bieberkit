/**
 * BieberKit
 *
 * @file        plugins/privacy/src/services/holds.ts
 * @description Which records a legal hold keeps from being anonymized or deleted (PDP-04, AUD-09).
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

import { AuditHold } from '@bieberkit/data/orm';
import type { AuditHoldRow } from '@bieberkit/data/orm';
import type { EntityManager } from './records.ts';

/** The holds that are not released, in every tenant that the unit of work can see. */
export const activeHolds = (em: EntityManager): Promise<AuditHoldRow[]> => em.find(AuditHold, { releasedAt: null });

/**
 * A record is held when a hold names it, or names its entity and no record, in its tenant or in none. A hold that names only an actor
 * covers what that person did, and not a record.
 */
export function isHeld(
  holds: readonly AuditHoldRow[],
  record: { readonly entity: string; readonly id: string; readonly tenant: string | undefined },
): boolean {
  return holds.some((hold) => {
    if (hold.tenant != null && hold.tenant !== record.tenant) return false;
    if (hold.recordId != null) return hold.recordId.toLowerCase() === record.id.toLowerCase();
    return hold.entity != null && hold.entity === record.entity;
  });
}
