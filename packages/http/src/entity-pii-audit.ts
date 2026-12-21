/**
 * BieberKit
 *
 * @file        packages/http/src/entity-pii-audit.ts
 * @description The audit of a read of personal data: one entry for each request and entity, with the fields, the count and the ids and never a value (PDP-05).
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

import { recordAudit, runInTransaction } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { piiFields } from '@bieberkit/data/schema';
import type { EntityDef } from '@bieberkit/data/schema';

/** The ids that an entry names. A list is at most 100 rows, so this is the whole page, and a longer one is cut. */
const MAX_IDS = 100;

/**
 * Writes `<entity>.pii.read` when the answer to a request holds a value of a `pii` field of the entity. The rows are those that the
 * caller is sent, by the keys of the API, so a field that the caller may not read, or did not ask for, is not named. It writes nothing
 * for an answer with no such value. A read that cannot be written down is not answered: the audit is part of the read (PDP-05).
 */
export async function auditPiiRead(
  db: Database,
  def: EntityDef<string>,
  rows: readonly Readonly<Record<string, unknown>>[],
): Promise<void> {
  const fields = piiFields([def]).filter((field) =>
    rows.some((row) => row[field.key] !== null && row[field.key] !== undefined),
  );
  if (fields.length === 0) return;
  const ids = rows.flatMap((row) => (typeof row['id'] === 'string' ? [row['id']] : [])).slice(0, MAX_IDS);
  const [only] = rows.length === 1 ? ids : [];
  await runInTransaction(db, async (em) => {
    recordAudit(em, {
      action: `${def.name}.pii.read`,
      entity: def.name,
      ...(only === undefined ? {} : { recordId: only }),
      data: { fields: fields.map((field) => field.key), count: rows.length, ids },
    });
    await em.flush();
  });
}
