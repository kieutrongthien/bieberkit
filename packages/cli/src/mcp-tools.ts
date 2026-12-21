/**
 * BieberKit
 *
 * @file        packages/cli/src/mcp-tools.ts
 * @description The tools of bieberkit mcp: they read the definitions, the routes, the dev log and the answer of bieberkit check, and never write (AI-04, MCP-04).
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

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compileEntities } from '@bieberkit/data/orm';
import type { EntityDef } from '@bieberkit/data';
import { McpError } from '@bieberkit/mcp';
import type { McpTool } from '@bieberkit/mcp';
import { loadApp } from './app.ts';

export interface McpToolDeps {
  readonly root: string;
  /** Runs `bieberkit check [rule]` and answers its `--json` document. */
  readonly check: (rule?: string) => Promise<unknown>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The `name` of each item of a list that a module contributes. */
function namesOf(value: unknown): string[] {
  return Array.isArray(value)
    ? value.flatMap((item) => (isRecord(item) && typeof item['name'] === 'string' ? [item['name']] : []))
    : [];
}

const isEntity = (value: unknown): value is EntityDef<string> =>
  isRecord(value) &&
  typeof value['name'] === 'string' &&
  typeof value['table'] === 'string' &&
  isRecord(value['fields']);

const FLAGS = ['optional', 'unique', 'index', 'searchable', 'encrypted', 'pii', 'localized'] as const;
const LIMITS = ['min', 'max', 'values', 'default', 'currency'] as const;

function fieldOf(name: string, def: EntityDef<string>['fields'][string]): Record<string, unknown> {
  const described: Record<string, unknown> = { name, kind: def.kind };
  for (const flag of FLAGS) if (def[flag] === true) described[flag] = true;
  for (const limit of LIMITS) if (def[limit] !== undefined) described[limit] = def[limit];
  if (def.target !== undefined) described['target'] = def.target().name;
  if (def.computed !== undefined) described['computed'] = true;
  return described;
}

const apiOf = (entity: EntityDef<string>): string[] =>
  Object.entries(entity.api)
    .filter(([, on]) => on === true || isRecord(on))
    .map(([name]) => name);

/** The permissions that an entity names, each with where it is named. */
function permissionsOf(entity: EntityDef<string>): [string, string][] {
  const found: [string, string][] = [];
  for (const [key, value] of Object.entries(entity.permissions)) {
    if (typeof value === 'string') found.push([value, `${entity.name} ${key}`]);
    if (key === 'fields' && isRecord(value)) {
      for (const [field, rules] of Object.entries(value)) {
        if (!isRecord(rules)) continue;
        for (const [action, permission] of Object.entries(rules)) {
          if (typeof permission === 'string') found.push([permission, `${entity.name}.${field} ${action}`]);
        }
      }
    }
  }
  return found;
}

const unknownEntity = (name: string, known: readonly string[]): McpError =>
  new McpError(`There is no entity ${name}.`, {
    code: 'BK_MCP_UNKNOWN_ENTITY',
    fix: `The entities are: ${known.join(', ') || 'none'}. list_entities names them.`,
  });

const WIDE = 500;

/** Every export of a file, as the application would load it: the address holds a hash of the content, so an edited file is read again. */
async function importExports(path: string): Promise<Record<string, unknown>> {
  const version = createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 16);
  const loaded: unknown = await import(`${pathToFileURL(path).href}?v=${version}`);
  return isRecord(loaded) ? loaded : {};
}

/** A path that is a source file inside the project, or `BK_MCP_PATH`. The agent names it, so it is never trusted. */
function sourceInside(root: string, file: string): string {
  const path = resolve(root, file);
  const inside = relative(root, path);
  const ok =
    !isAbsolute(file) &&
    inside !== '' &&
    !inside.startsWith('..') &&
    !inside.split(sep).includes('node_modules') &&
    ['.ts', '.mts', '.js', '.mjs'].includes(extname(path));
  if (!ok || !existsSync(path)) {
    throw new McpError(`${file} is not a source file of the project.`, {
      code: 'BK_MCP_PATH',
      fix: 'Name a .ts, .js or .mjs file inside the project by its path from the root, for example apps/server/src/modules/crm/entities/item.ts.',
    });
  }
  return path;
}

export function mcpTools(deps: McpToolDeps): McpTool[] {
  const none = { type: 'object', properties: {} } as const;
  return [
    {
      name: 'list_modules',
      description: 'The modules of the application in boot order: the entities, jobs and workflows that each declares.',
      inputSchema: none,
      run: async () => {
        const app = await loadApp(deps.root);
        return app.modules.map((module) => ({
          name: module.name,
          entities: namesOf(module.contributions['entities']),
          jobs: namesOf(module.contributions['jobs']),
          workflows: namesOf(module.contributions['workflows']),
        }));
      },
    },
    {
      name: 'list_entities',
      description: 'Each entity with its table, whether it belongs to a tenant, and the routes that its api makes.',
      inputSchema: none,
      run: async () =>
        (await loadApp(deps.root)).entities.map((entity) => ({
          name: entity.name,
          table: entity.table,
          tenant: entity.tenant,
          softDelete: entity.softDelete,
          api: apiOf(entity),
        })),
    },
    {
      name: 'describe_entity',
      description: 'The fields of an entity with their kinds and flags, its permissions, its api and its actions.',
      inputSchema: {
        type: 'object',
        properties: { name: { type: 'string', description: 'module.Entity, for example crm.Person' } },
        required: ['name'],
      },
      run: async (args) => {
        const entities = (await loadApp(deps.root)).entities;
        const entity = entities.find((candidate) => candidate.name === args['name']);
        if (entity === undefined)
          throw unknownEntity(
            String(args['name']),
            entities.map((candidate) => candidate.name),
          );
        return {
          name: entity.name,
          table: entity.table,
          tenant: entity.tenant,
          softDelete: entity.softDelete,
          features: entity.features,
          fields: Object.entries(entity.fields).map(([name, def]) => fieldOf(name, def)),
          permissions: entity.permissions,
          api: apiOf(entity),
          actions: Object.keys(entity.actions),
        };
      },
    },
    {
      name: 'list_permissions',
      description: 'Every permission that the entities and the routes name, with where each is used.',
      inputSchema: none,
      run: async () => {
        const app = await loadApp(deps.root);
        const used = new Map<string, string[]>();
        const add = (permission: string, where: string): void =>
          void used.set(permission, [...(used.get(permission) ?? []), where]);
        for (const entity of app.entities)
          for (const [permission, where] of permissionsOf(entity)) add(permission, where);
        for (const route of app.routes)
          if (route.permission !== undefined) add(route.permission, `${route.method} ${route.url}`);
        return [...used.entries()]
          .toSorted(([a], [b]) => a.localeCompare(b))
          .map(([permission, where]) => ({ permission, used: where }));
      },
    },
    {
      name: 'list_routes',
      description: 'The routes of the application with the permission that each needs, or public.',
      inputSchema: none,
      run: async () =>
        (await loadApp(deps.root)).routes
          .map((route) => ({
            method: route.method,
            url: route.url,
            access: route.public === true ? 'public' : (route.permission ?? 'none'),
          }))
          .toSorted((a, b) => (a.url === b.url ? a.method.localeCompare(b.method) : a.url.localeCompare(b.url))),
    },
    {
      name: 'list_workflows',
      description: 'The workflows of the application with the names of their steps.',
      inputSchema: none,
      run: async () =>
        (await loadApp(deps.root)).modules.flatMap((module) => {
          const workflows: unknown = module.contributions['workflows'];
          return Array.isArray(workflows)
            ? workflows.flatMap((workflow) =>
                isRecord(workflow) && typeof workflow['name'] === 'string'
                  ? [{ name: workflow['name'], steps: namesOf(workflow['steps']) }]
                  : [],
              )
            : [];
        }),
    },
    {
      name: 'recent_logs',
      description:
        'The last lines of what bieberkit dev printed, from .bieberkit/dev.log. errors_only keeps the lines of level error and above.',
      inputSchema: {
        type: 'object',
        properties: {
          lines: { type: 'number', description: `How many lines, at most ${WIDE}. Default 50.` },
          errors_only: { type: 'boolean' },
        },
      },
      run: (args) => {
        const file = resolve(deps.root, '.bieberkit', 'dev.log');
        if (!existsSync(file)) {
          return {
            available: false,
            hint: 'Start the project with bieberkit dev: it writes what it prints to .bieberkit/dev.log.',
          };
        }
        const count = Math.min(WIDE, Math.max(1, Math.trunc(typeof args['lines'] === 'number' ? args['lines'] : 50)));
        const all = readFileSync(file, 'utf8')
          .split('\n')
          .filter((line) => line !== '');
        const lines = args['errors_only'] === true ? all.filter(isErrorLine) : all;
        return { available: true, lines: lines.slice(-count) };
      },
    },
    {
      name: 'validate_entity',
      description:
        'Loads a file of the project that defines entities and says whether each entity is valid, or what is wrong and how to fix it. The file runs, as it does when the application starts.',
      inputSchema: {
        type: 'object',
        properties: { file: { type: 'string', description: 'The path from the root of the project.' } },
        required: ['file'],
      },
      run: async (args) => {
        const path = sourceInside(deps.root, String(args['file']));
        try {
          const entities = Object.values(await importExports(path)).filter(isEntity);
          compileEntities(entities, {});
          return { valid: true, entities: entities.map((entity) => entity.name) };
        } catch (error) {
          const code: unknown = isRecord(error) || error instanceof Error ? Reflect.get(error, 'code') : undefined;
          const fix: unknown = isRecord(error) || error instanceof Error ? Reflect.get(error, 'fix') : undefined;
          return {
            valid: false,
            code: typeof code === 'string' ? code : 'unknown',
            message: error instanceof Error ? error.message : String(error),
            ...(typeof fix === 'string' ? { fix } : {}),
          };
        }
      },
    },
    {
      name: 'run_check',
      description: 'Runs bieberkit check (all rules, or one) and answers its violations, each with a code and the fix.',
      inputSchema: {
        type: 'object',
        properties: {
          rule: {
            type: 'string',
            description:
              'headers, env-access, boundaries, orm, sql, transactions, migrations, layout, routes or generated.',
          },
        },
      },
      run: (args) => deps.check(typeof args['rule'] === 'string' ? args['rule'] : undefined),
    },
  ];
}

/** A line of the dev log that is an error: a log record of level 50 or more, or text that says so. */
function isErrorLine(line: string): boolean {
  try {
    const record: unknown = JSON.parse(line);
    if (isRecord(record) && typeof record['level'] === 'number') return record['level'] >= 50;
  } catch {
    // A line that is not JSON is text from a program: it counts when it says error.
  }
  return /\berror\b/i.test(line);
}
