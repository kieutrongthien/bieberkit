/**
 * BieberKit
 *
 * @file        packages/data/src/orm/sqlite-schema.ts
 * @description Reads the foreign keys of a SQLite table with the columns that belong to one key kept together, which the ORM does not do, so that a schema that has not changed has nothing to update (DATA-20, DATA-27).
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

/** A row of `pragma foreign_key_list`: the rows with the same `id` are the columns of one key, in the order of `seq`. */
interface KeyColumn {
  readonly id: number;
  readonly seq: number;
  readonly table: string;
  readonly from: string;
  readonly to: string;
  readonly on_update: string;
  readonly on_delete: string;
}

/** What this module uses of the ORM. It types these per driver, so only the parts that are read are named. */
interface Connection {
  execute(sql: string, params?: unknown[], method?: 'all', ctx?: unknown): Promise<unknown>;
}

interface Platform {
  getIndexName(table: string, columns: string[], type: 'foreign'): string;
}

interface SchemaHelper {
  getColumnDefinitions(
    connection: Connection,
    table: string,
    schema?: string,
    ctx?: unknown,
  ): Promise<{ constraints?: string[] }>;
  getForeignKeys(
    connection: Connection,
    table: string,
    schema?: string,
    ctx?: unknown,
  ): Promise<Record<string, object>>;
}

function keyColumns(rows: unknown): KeyColumn[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((row: unknown) => {
    const text = (name: string): string => String(Reflect.get(Object(row), name));
    return {
      id: Number(text('id')),
      seq: Number(text('seq')),
      table: text('table'),
      from: text('from'),
      to: text('to'),
      on_update: text('on_update'),
      on_delete: text('on_delete'),
    };
  });
}

/**
 * Replaces the reader of foreign keys of the schema helper of this ORM instance. The one of MikroORM 7.2 makes one key of every
 * row of the pragma, so the key `(tenant_id, x_id)` is read back as two keys that no entity has. Every update of the schema then
 * rebuilt each table with such a key, at each start in development, and two keys that start with `tenant_id` hid one another.
 */
export function readCompositeForeignKeys(platform: object): void {
  // The platform of SQLite has both. The ORM types it per driver, and `initOrm` hands over the one of this driver.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const keys = platform as Platform & { getSchemaHelper(): SchemaHelper };
  const helper = keys.getSchemaHelper();
  helper.getForeignKeys = async (connection, table, schema, ctx) => {
    const { constraints } = await helper.getColumnDefinitions(connection, table, schema, ctx);
    const prefix = schema === undefined || schema === '' ? '' : `\`${schema.replaceAll('`', '``')}\`.`;
    const rows = keyColumns(
      await connection.execute(`pragma ${prefix}foreign_key_list(\`${table.replaceAll('`', '``')}\`)`, [], 'all', ctx),
    );
    const byKey = Map.groupBy(rows, (row) => row.id);
    const found: Record<string, object> = {};
    for (const group of byKey.values()) {
      const columns = group.toSorted((a, b) => a.seq - b.seq);
      const first = columns[0];
      if (first === undefined) continue;
      const columnNames = columns.map((column) => column.from);
      const referencedColumnNames = columns.map((column) => column.to);
      const constraintName = keys.getIndexName(table, columnNames, 'foreign');
      const constraint = constraints?.find((text) => text.includes(constraintName));
      found[constraintName] = {
        constraintName,
        columnName: columnNames[0],
        columnNames,
        localTableName: schema === undefined || schema === '' ? table : `${schema}.${table}`,
        referencedTableName: first.table,
        referencedColumnName: referencedColumnNames[0],
        referencedColumnNames,
        updateRule: first.on_update.toLowerCase(),
        deleteRule: first.on_delete.toLowerCase(),
        deferMode: /\sdeferrable initially (deferred|immediate)/i.exec(constraint ?? '')?.[1]?.toLowerCase(),
      };
    }
    return found;
  };
}
