/**
 * BieberKit
 *
 * @file        packages/testing/src/permissions.ts
 * @description The generated permission and tenant tests of a module: the cases of permissionMatrix run against every entity that has an API, on a real database (TST-02, TST-03, section 21).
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

/* oxlint-disable vitest/no-conditional-tests, vitest/expect-expect, vitest/no-disabled-tests -- `describeEntityPermissions` is a helper that registers suites: the cases come from the permissions of the entity, and each case asserts inside `permissionMatrix`. */

import { afterAll, beforeAll, describe, it } from 'vitest';
import { permissionMatrix } from '@bieberkit/auth/testing';
import type { MatrixCaller, MatrixHarness, MatrixOptions } from '@bieberkit/auth/testing';
import type { ModuleDef } from '@bieberkit/core';
import { uuid7 } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';
import { entityOfSchema, runInUnitOfWork } from '@bieberkit/data/orm';
import { apiFields } from '@bieberkit/data/schema';
import { entityPath } from '@bieberkit/http';
import { createTestApp } from './app.ts';
import type { TestApp } from './app.ts';
import { createClient } from './client.ts';
import type { Client } from './client.ts';
import type { OpenDatabase } from './database.ts';

export interface EntityPermissionOptions {
  readonly modules: readonly ModuleDef[];
  /** Makes the database. Defaults to SQLite in memory. A suite on every dialect gives the `open` of `describeDialects`. */
  readonly open?: OpenDatabase;
  /** Values for the fields that no sample can fill (`f.custom`), by entity name and then by field name. */
  readonly values?: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  /** Only these entities. Defaults to every entity of the modules that has an API. */
  readonly only?: readonly string[];
  /**
   * Entities that the cases cannot cover, by name, with the reason. The tests are listed as skipped, so that the gap is seen and a
   * reason is written down (an entity that only a route of the plugin writes, for example).
   */
  readonly skip?: Readonly<Record<string, string>>;
  /**
   * The two tenants that the cases use, by entity name, when the first is not a tenant like the others: the rows of an entity that
   * belongs to the system are read in the nil tenant, for example.
   */
  readonly tenants?: Readonly<Record<string, readonly [string, string]>>;
  /** The scoped permissions and the rows for their conditions, by entity name, as `permissionMatrix` takes them. */
  readonly matrix?: Readonly<Record<string, MatrixOptions>>;
}

const need = <T>(value: T | undefined): T => {
  if (value === undefined) throw new Error('The app of the permission tests is not ready.');
  return value;
};

function entitiesOf(options: EntityPermissionOptions): EntityDef<string>[] {
  return options.modules
    .flatMap((module) => {
      const found: unknown = module.contributions['entities'];
      // The package of the key declared its type, `readonly EntityDef[]`.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      return Array.isArray(found) ? (found as EntityDef<string>[]) : [];
    })
    .filter((entity) => options.only === undefined || options.only.includes(entity.name))
    .filter((entity) => Object.values(entity.api).some((enabled) => enabled === true));
}

/** The body that a sample needs to be valid: the relations that the entity requires are made once, so their keys can be reused. */
function relationKeys(entity: EntityDef<string>): string[] {
  return apiFields(entity)
    .filter((field) => field.def.kind === 'belongsTo')
    .map((field) => field.key);
}

/** A field that an update may change without breaking a rule: text that is not unique, or else a number or a flag. */
function editableOf(entity: EntityDef<string>): string | undefined {
  const fields = apiFields(entity).filter(
    (field) => field.def.unique !== true && field.def.kind !== 'belongsTo' && field.def.kind !== 'state',
  );
  const text = fields.find((field) => ['string', 'text'].includes(field.def.kind) && field.def.optional !== true);
  return (text ?? fields.find((field) => ['string', 'text', 'int', 'boolean'].includes(field.def.kind)))?.key;
}

function harnessOf(
  app: () => TestApp,
  entity: EntityDef<string>,
  given: Readonly<Record<string, unknown>>,
  named: readonly [string, string] | undefined,
): MatrixHarness {
  const tenants: readonly [string, string] = named ?? [uuid7(), uuid7()];
  const relations = relationKeys(entity);
  const key = editableOf(entity);
  const callerOf = (client: Client, id: string): MatrixCaller => ({
    id,
    get: (url, headers) => client.get(url, headers),
    post: (url, payload, headers) => client.post(url, payload, headers),
    patch: (url, payload, version, headers) => client.patch(url, payload, version, headers),
    delete: (url, version, headers) => client.delete(url, version, headers),
    // The same user in another tenant: the roles of this one are not there, which is what the isolation cases check.
    inTenant: (tenant) =>
      callerOf(
        createClient(app().server, id, () => tenant),
        id,
      ),
  });
  return {
    entity,
    path: entityPath(entity),
    tenants,
    sample: (extra = {}) => {
      const body = app()
        .factory(entity)
        .build({ ...given, ...extra });
      // A required relation is not in a sample: the row that a test stores gets its parent from the factory.
      return body;
    },
    edit: () =>
      key === undefined
        ? {}
        : {
            [key]: app()
              .factory(entity)
              .build({ ...given })[key],
          },
    valueOf: (field) =>
      app()
        .factory(entity)
        .build({ ...given })[field],
    caller: async (permissions, options = {}) => {
      const id = options.userId ?? uuid7();
      const tenant = options.tenant ?? tenants[0];
      return callerOf(await app().withTenant(tenant).actingWith(id, permissions), id);
    },
    seed: async (tenant, rows) => {
      const ids: string[] = [];
      for (const row of rows) {
        // The parents are made in the tenant of the row, and not taken from a body that was made for another one.
        const own = Object.fromEntries(Object.entries(row).filter(([name]) => !relations.includes(name)));
        const made = await app()
          .withTenant(tenant)
          .factory(entity)
          .create({ ...given, ...own });
        ids.push(String(made['id']));
      }
      return ids;
    },
    stored: (id, field) => {
      const { db, schemas } = app();
      const schema = schemas.find((candidate) => entityOfSchema(candidate).name === entity.name);
      if (schema === undefined) return Promise.resolve(undefined);
      return db.asSystem('the test reads a value behind every rule', () =>
        runInUnitOfWork(db, async (em) => {
          const row = await em.findOne(schema, { id });
          return row === null ? undefined : row[field];
        }),
      );
    },
  };
}

/**
 * Registers, for every entity of the modules that has an API, the cases that `permissionMatrix` makes from its permissions: a caller
 * with no permission is refused, a permission opens what it names and nothing else, a masked field is hidden and refused without its
 * permission, and a tenant sees, changes and removes only its own rows. A project and each first-party plugin write one line (section 21).
 */
export function describeEntityPermissions(options: EntityPermissionOptions): void {
  for (const entity of entitiesOf(options)) {
    const reason = options.skip?.[entity.name];
    if (reason !== undefined) {
      describe.skip(`${entity.name} permissions (${reason})`, () => {
        it('is covered elsewhere', () => undefined);
      });
      continue;
    }
    // Rows of an entity without a tenant are the same for everyone, so the cases about tenants have nothing to say.
    const cases = permissionMatrix(entity, options.matrix?.[entity.name]).filter(
      (item) => entity.tenant || !item.id.startsWith('tenant-isolation'),
    );
    describe(`${entity.name} permissions`, () => {
      let app: TestApp | undefined;
      beforeAll(async () => {
        app = await createTestApp({
          modules: options.modules,
          ...(options.open === undefined ? {} : { open: options.open }),
        });
      });
      afterAll(async () => {
        await app?.close();
      });
      const harness = harnessOf(
        () => need(app),
        entity,
        options.values?.[entity.name] ?? {},
        options.tenants?.[entity.name],
      );
      for (const item of cases) it(`TST-03 ${item.title} (${item.id})`, () => item.run(harness));
    });
  }
}
