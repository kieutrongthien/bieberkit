/**
 * BieberKit
 *
 * @file        packages/documents/src/documents.ts
 * @description The documents of a project, put together: the routes, the job and the prune that a server registers (MOD-14, ADR 0065).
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

import { BkError } from '@bieberkit/core';
import { entityOfSchema } from '@bieberkit/data/orm';
import type { OrmSchema } from '@bieberkit/data/orm';
import { entityPath, entityRoutes } from '@bieberkit/http';
import type { RouteDef } from '@bieberkit/http';
import type { JobDef, Queue, Schedule } from '@bieberkit/queue';
import type { DocumentRenderer } from './contract.ts';
import type { DocumentDef } from './define.ts';
import { PRUNE_JOB, pruneJob, RENDER_REQUESTED, renderJob } from './engine.ts';
import type { EngineOptions } from './engine.ts';
import { documentRoutes } from './routes.ts';

export interface DocumentsOptions extends Omit<EngineOptions, 'definitions' | 'gets' | 'renderer'> {
  /** The documents of the modules. */
  readonly definitions: readonly DocumentDef[];
  /** The entities of the project, to find what a document prints. */
  readonly schemas: readonly OrmSchema[];
  /** Makes the PDF. Without one a project may declare no document. */
  readonly renderer?: DocumentRenderer | undefined;
}

export interface Documents {
  /** Register them in the queue of every role: the web role dispatches them and the worker runs them. */
  readonly jobs: readonly JobDef[];
  /** For the scheduler: the prune of what has passed its time, every hour. */
  readonly schedules: readonly Schedule[];
  /** Maps the event of a request for a render to its job. */
  subscribe(queue: Queue): void;
  readonly routes: readonly RouteDef[];
  /** The permissions that the documents ask for, to be added to those of the app. */
  readonly permissions: readonly string[];
}

const invalid = (message: string, fix: string): BkError => new BkError(message, { code: 'DOCUMENT_DEF_INVALID', fix });

export function createDocuments(options: DocumentsOptions): Documents {
  const definitions = new Map<string, DocumentDef>();
  const gets = new Map<string, RouteDef>();
  const byName = new Map(options.schemas.map((schema) => [entityOfSchema(schema).name, schema]));
  for (const def of options.definitions) {
    if (definitions.has(def.name)) {
      throw invalid(`Two documents are named "${def.name}".`, 'Give each document a name of its own.');
    }
    const schema = byName.get(def.entity);
    if (schema === undefined) {
      throw invalid(
        `The document "${def.name}" prints "${def.entity}", which no module declares.`,
        'Name an entity of the project, such as sales.Invoice.',
      );
    }
    const entity = entityOfSchema(schema);
    const get = entityRoutes(schema, { db: options.db, schemas: options.schemas }).find(
      (route) => route.method === 'GET' && route.url === `${entityPath(entity)}/:id`,
    );
    if (get === undefined) {
      throw invalid(
        `The document "${def.name}" prints "${def.entity}", which has no get route.`,
        'Set api: { get: true } on the entity: a document reads the record as a person reads it.',
      );
    }
    definitions.set(def.name, def);
    gets.set(def.entity, get);
  }
  if (definitions.size > 0 && options.renderer === undefined) {
    throw new BkError('A project declares documents and no renderer makes them.', {
      code: 'DOCUMENT_RENDERER_MISSING',
      fix: 'Give createDocuments a renderer: createReactPdf of @bieberkit/documents/react-pdf, which needs @react-pdf/renderer.',
    });
  }
  const renderer = options.renderer ?? {
    render: () =>
      Promise.reject(new BkError('There is no renderer.', { code: 'DOCUMENT_RENDERER_MISSING', fix: 'Give one.' })),
  };
  const engine = { ...options, definitions, gets, renderer };
  const render = renderJob(engine);
  const prune = pruneJob(engine);
  return {
    jobs: definitions.size === 0 ? [] : [render, prune],
    schedules: definitions.size === 0 ? [] : [{ name: PRUNE_JOB, cron: '53 * * * *', job: prune, input: {} }],
    subscribe: (queue) => {
      if (definitions.size > 0) queue.subscribe(RENDER_REQUESTED, render);
    },
    routes: definitions.size === 0 ? [] : documentRoutes(engine),
    permissions: [...new Set([...definitions.values()].map((def) => def.permission))],
  };
}
