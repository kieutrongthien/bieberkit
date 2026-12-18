/**
 * BieberKit
 *
 * @file        plugins/privacy/src/services/retention.ts
 * @description The retention sweep: expired rows of every entity with a rule are anonymized or deleted, in batches, in each tenant, and a row under a legal hold is spared (PDP-04).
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

import type { EntityDef } from '@bieberkit/data';
import { cutoffOf } from '@bieberkit/data/schema';
import { anonymizeRecord, recordAudit, runInTransaction } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { activeHolds, isHeld } from './holds.ts';
import { classOf, read, tenantOf } from './records.ts';

/** How many rows one transaction takes. */
export const BATCH = 200;

export interface RetentionService {
  /** One sweep of every entity with a rule. A second sweep that follows it finds nothing to do. */
  run(): Promise<{ readonly anonymized: number; readonly deleted: number }>;
}

export function createRetention(input: {
  readonly db: Database;
  readonly entities: readonly EntityDef<string>[];
  readonly now?: () => number;
}): RetentionService {
  const { db, entities } = input;
  const now = input.now ?? Date.now;

  /** One batch in one transaction. It gives the last id that it looked at, so that held rows are not read again. */
  async function batch(
    entity: EntityDef<string>,
    after: string,
  ): Promise<{ last: string; changed: number } | undefined> {
    const rule = entity.retention;
    if (rule === undefined) return undefined;
    return runInTransaction(db, async (em) => {
      const cls = classOf(em, entity.name);
      const rows = await em.find(
        cls,
        {
          [rule.from]: { $lt: cutoffOf(rule, now()) },
          ...(rule.action === 'anonymize' ? { anonymizedAt: null } : {}),
          ...(after === '' ? {} : { id: { $gt: after } }),
        },
        { orderBy: { id: 'asc' }, limit: BATCH },
      );
      const last = rows.at(-1);
      if (last === undefined) return undefined;
      const holds = await activeHolds(em);
      const free = rows.filter(
        (row) => !isHeld(holds, { entity: entity.name, id: String(read(row, 'id')), tenant: tenantOf(row) }),
      );
      if (rule.action === 'anonymize') {
        for (const row of free) anonymizeRecord(em, entity, row);
      } else if (free.length > 0) {
        await em.nativeDelete(cls, { id: { $in: free.map((row) => String(read(row, 'id'))) } });
        const byTenant = Map.groupBy(free, (row) => tenantOf(row) ?? '');
        for (const [tenant, group] of byTenant) {
          recordAudit(em, {
            action: `${entity.name}.retention.deleted`,
            entity: entity.name,
            data: { count: group.length },
            ...(tenant === '' ? {} : { tenantId: tenant }),
          });
        }
      }
      await em.flush();
      return { last: String(read(last, 'id')), changed: free.length };
    });
  }

  return {
    async run() {
      const total = { anonymized: 0, deleted: 0 };
      const ruled = entities.filter((entity) => entity.retention !== undefined);
      if (ruled.length === 0) return total;
      // A job has no tenant: it reads every tenant, and each row is written back in its own (DATA-09).
      await db.asSystem('privacy retention', async () => {
        for (const entity of ruled) {
          let after = '';
          for (;;) {
            const done = await batch(entity, after);
            if (done === undefined) break;
            after = done.last;
            if (entity.retention?.action === 'delete') total.deleted += done.changed;
            else total.anonymized += done.changed;
          }
        }
      });
      return total;
    },
  };
}
