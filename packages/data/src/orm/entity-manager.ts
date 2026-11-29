/**
 * BieberKit
 *
 * @file        packages/data/src/orm/entity-manager.ts
 * @description The EntityManager of BieberKit: a tenant filter that cannot be switched off, version errors as 412, and the guard for native writes (DATA-09, DATA-21, API-13).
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

import { EntitySchema, OptimisticLockError } from '@mikro-orm/core';
import type {
  ConnectionType,
  EntityData,
  EntityMetadata,
  EntityName,
  FilterOptions,
  FilterQuery,
  FindOneOptions,
  FindOptions,
  LoggingOptions,
  NativeInsertUpdateOptions,
  Primary,
  RequiredEntityData,
  UpdateOptions,
} from '@mikro-orm/core';
import { SqlEntityManager } from '@mikro-orm/sql';
import type { QueryBuilder } from '@mikro-orm/sql';
import { dataError } from '../errors.ts';
import { byTargetId } from './relation-conditions.ts';
import { correctTenantKeyColumns } from './tenant-key-columns.ts';
import { assertShadowsWritten } from './shadow.ts';
import { assertStateNotWritten } from './state-guard.ts';
import { isSystemScope } from './tenant.ts';
import { staleVersion } from './version.ts';

correctTenantKeyColumns();

type FilterType = 'read' | 'update' | 'delete';

/** True for a name, a class or a schema, and false for an entity instance, which carries its own data. */
function isEntityName<Entity extends object>(value: EntityName<Entity> | Entity): value is EntityName<Entity> {
  return typeof value === 'string' || typeof value === 'function' || value instanceof EntitySchema;
}

/** Whether the caller asked for the tenant filter to be off: `filters: false`, or `filters: { tenant: false }`. */
function disablesTenant(options: FilterOptions | undefined): boolean {
  if (options === false) return true;
  return typeof options === 'object' && !Array.isArray(options) && options['tenant'] === false;
}

/** What of a query builder is written again: its conditions, and those of its clones. */
function readingById<Builder extends object>(builder: Builder, meta: EntityMetadata): Builder {
  const where: unknown = Reflect.get(builder, 'where');
  const clone: unknown = Reflect.get(builder, 'clone');
  if (typeof where !== 'function' || typeof clone !== 'function') return builder;
  // `andWhere` and `orWhere` go through `where`. A condition that is written as SQL is text, and stays.
  Reflect.set(builder, 'where', (condition: unknown, ...rest: unknown[]): unknown =>
    Reflect.apply(where, builder, [byTargetId(meta, condition), ...rest]),
  );
  Reflect.set(builder, 'clone', (...given: unknown[]): unknown =>
    readingById(Object(Reflect.apply(clone, builder, given)), meta),
  );
  return builder;
}

/**
 * The EntityManager that every `Database` uses. It adds four rules to MikroORM, and keeps the rest:
 * the tenant filter cannot be disabled outside `asSystem` (DATA-09), a stale flush is `DATA_VERSION_STALE` (API-13), a native
 * write of a compared field must also write its shadow column (DATA-21), and a condition on a relation that shares the tenant
 * column of the row is run on the id of its target (DATA-20).
 */
export class BieberEntityManager extends SqlEntityManager {
  override async applyFilters<Entity extends object>(
    entityName: EntityName<Entity>,
    where: FilterQuery<Entity> | undefined,
    options: FilterOptions | undefined,
    type: FilterType,
    findOptions?: FindOptions<Entity> | FindOneOptions<Entity>,
  ): Promise<FilterQuery<Entity> | undefined> {
    const meta = this.getMetadata().find(entityName);
    if (meta?.filters['tenant'] !== undefined && disablesTenant(options) && !isSystemScope()) {
      throw dataError(
        'DATA_TENANT_FILTER_DISABLED',
        500,
        `The tenant filter of ${meta.className} cannot be switched off here.`,
        'Reading across tenants goes through db.asSystem(reason, fn), which is audited.',
      );
    }
    return super.applyFilters(entityName, where, options, type, findOptions);
  }

  /** Every condition of a find, a count, a native update or delete, and of the load of a relation passes here. */
  protected override processWhere<
    Entity extends object,
    Hint extends string = never,
    Fields extends string = never,
    Excludes extends string = never,
  >(
    entityName: EntityName<Entity>,
    where: FilterQuery<Entity>,
    options: FindOptions<Entity, Hint, Fields, Excludes> | FindOneOptions<Entity, Hint, Fields, Excludes>,
    type: FilterType,
  ): Promise<FilterQuery<Entity>> {
    const meta = this.getMetadata().find(entityName);
    // The same condition, with some of its keys written another way, which the type of the ORM cannot say.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    const written = meta === undefined ? where : (byTargetId(meta, where) as FilterQuery<Entity>);
    return super.processWhere(entityName, written, options, type);
  }

  override createQueryBuilder<Entity extends object, RootAlias extends string = never>(
    entityName: EntityName<Entity> | QueryBuilder<Entity>,
    alias?: RootAlias,
    type?: ConnectionType,
    loggerContext?: LoggingOptions,
  ): QueryBuilder<Entity, RootAlias> {
    const builder = super.createQueryBuilder<Entity, RootAlias>(entityName, alias, type, loggerContext);
    const meta = this.getMetadata().find(builder.mainAlias.entityName);
    return meta === undefined ? builder : readingById(builder, meta);
  }

  override async flush(): Promise<void> {
    try {
      await super.flush();
    } catch (error) {
      if (error instanceof OptimisticLockError) throw staleVersion(error);
      throw error;
    }
  }

  override async nativeUpdate<Entity extends object>(
    entityName: EntityName<Entity>,
    where: FilterQuery<NoInfer<Entity>>,
    data: EntityData<Entity>,
    options?: UpdateOptions<Entity>,
  ): Promise<number> {
    assertShadowsWritten(this.getMetadata().get(entityName), data);
    assertStateNotWritten(this.getMetadata().get(entityName), data, false);
    return super.nativeUpdate(entityName, where, data, options);
  }

  override async insert<Entity extends object>(
    entityNameOrEntity: EntityName<Entity> | Entity,
    data?: NoInfer<RequiredEntityData<Entity> | Entity>,
    options?: NativeInsertUpdateOptions<Entity>,
  ): Promise<Primary<Entity>> {
    if (data !== undefined && isEntityName(entityNameOrEntity)) {
      assertShadowsWritten(this.getMetadata().get(entityNameOrEntity), data);
      assertStateNotWritten(this.getMetadata().get(entityNameOrEntity), data, true);
    }
    return super.insert(entityNameOrEntity, data, options);
  }

  override async insertMany<Entity extends object>(
    entityNameOrEntities: EntityName<Entity> | Entity[],
    data?: NoInfer<RequiredEntityData<Entity>[] | Entity[]>,
    options?: NativeInsertUpdateOptions<Entity>,
  ): Promise<Primary<Entity>[]> {
    if (data !== undefined && !Array.isArray(entityNameOrEntities)) {
      for (const row of data) {
        assertShadowsWritten(this.getMetadata().get(entityNameOrEntities), row);
        assertStateNotWritten(this.getMetadata().get(entityNameOrEntities), row, true);
      }
    }
    return super.insertMany(entityNameOrEntities, data, options);
  }
}
