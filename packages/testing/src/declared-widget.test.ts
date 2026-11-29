/**
 * BieberKit
 *
 * @file        packages/testing/src/declared-widget.test.ts
 * @description Tests that the metadata keeps the widget that a field declares for a caller who may only read, whose control is the read-only one (META-02, UI-35).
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

import { expect, it } from 'vitest';
import { defineModule } from '@bieberkit/core';
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';
import { registerMeta } from '@bieberkit/http';
import { createTestApp } from './app.ts';

const Task: EntityDef<'job.Task'> = defineEntity({
  name: 'job.Task',
  table: 'job_tasks',
  fields: {
    id: f.id(),
    title: f.string({ max: 40 }),
    ownerId: f.string({ max: 36 }).admin({ widget: 'person' }),
  },
  permissions: { read: 'job.task.read' },
  api: { list: true, get: true, create: true },
});

it('META-02 names the widget that a field declares, also to a caller who may only read it', async () => {
  const app = await createTestApp({
    modules: [defineModule({ name: 'job', entities: [Task] })],
    roles: { reader: ['job.task.read'] },
  });
  registerMeta(app.server, app.entities);
  for (const role of ['reader', 'admin']) {
    const reply = await (await app.actingAs(app.newUser(), [role])).get('/api/v1/_meta');
    const entities: unknown = reply.body['entities'];
    const fields: unknown = Reflect.get(Object(Array.isArray(entities) ? entities[0] : undefined), 'fields');
    const found = (Array.isArray(fields) ? fields : []).map((field: unknown) => [
      Reflect.get(Object(field), 'key'),
      Reflect.get(Object(field), 'declaredWidget'),
    ]);
    expect(found, `as ${role}`).toEqual(
      expect.arrayContaining([
        ['ownerId', 'person'],
        ['title', undefined],
      ]),
    );
  }
  await app.close();
});
