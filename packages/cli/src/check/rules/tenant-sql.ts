/**
 * BieberKit
 *
 * @file        packages/cli/src/check/rules/tenant-sql.ts
 * @description Rule tenant-sql: a raw statement on the table of an entity with tenant: true that does not name the tenant skips the tenant filter of the ORM, so it is reported (DATA-09).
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

import { lineAt, matchesInCode } from '../code.ts';
import type { Rule, Violation } from '../rule.ts';
import { isCode, violation } from '../rule.ts';

/** The text of a statement that is written out: the `sql` tag with its template, or the first argument of a call that runs text as SQL. */
const STATEMENTS: readonly RegExp[] = [
  /\bsql\s*`([^`]*)`/g,
  /\.\s*(?:raw|execute|query)\s*\(\s*(`[^`]*`|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")/g,
];

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const tenantSqlRule: Rule = {
  name: 'tenant-sql',
  summary:
    'A raw statement on the table of a tenant entity must name the tenant: it does not pass the tenant filter of the ORM (DATA-09).',
  run: async ({ files, app }) => {
    const found: { readonly path: string; readonly text: string; readonly index: number; readonly sql: string }[] = [];
    for (const file of files.filter(isCode)) {
      for (const pattern of STATEMENTS) {
        for (const match of matchesInCode(file.text, pattern)) {
          found.push({ path: file.path, text: file.text, index: match.index, sql: match[1] ?? '' });
        }
      }
    }
    if (found.length === 0) return [];
    const { entities } = await app();
    const tables = entities
      .filter((entity) => entity.tenant)
      .map((entity) => ({
        table: entity.table,
        pattern: new RegExp(`(?<![\\w$])${escape(entity.table)}(?![\\w$])`, 'i'),
      }));
    const out: Violation[] = [];
    for (const statement of found) {
      if (/tenant/i.test(statement.sql)) continue;
      const hit = tables.find(({ pattern }) => pattern.test(statement.sql));
      if (hit === undefined) continue;
      out.push(
        violation(
          'tenant-sql',
          'BK_SQL_NO_TENANT',
          statement.path,
          lineAt(statement.text, statement.index),
          `A raw statement reads or changes ${hit.table}, a table of a tenant entity, and does not name the tenant.`,
          'Add `tenant_id = <the tenant of the request>` to the statement, or use the ORM, whose filter does it. A report across tenants goes through db.asSystem(reason, fn), with `// bieberkit-ignore BK_SQL_NO_TENANT: <why>` (DATA-09).',
          'warning',
        ),
      );
    }
    return out.toSorted((a, b) => (a.file === b.file ? a.line - b.line : a.file < b.file ? -1 : 1));
  },
};
