/**
 * BieberKit
 *
 * @file        packages/cli/src/mcp.test.ts
 * @description Tests of bieberkit mcp: the tools over a throwaway project, and the refusal to run in production (AI-04, MCP-04).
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

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { afterEach, describe, expect, it } from 'vitest';
import { createRunner } from 'create-bieberkit/kit';
import { createMcpServer } from '@bieberkit/mcp';
import { mcpCommand } from './commands/mcp.ts';
import { mcpTools } from './mcp-tools.ts';
import { CRM_MODULE, makeProject } from './testing/project.ts';
import type { Fixture } from './testing/project.ts';

const fixtures: Fixture[] = [];
afterEach(() => {
  for (const fixture of fixtures.splice(0)) fixture.cleanup();
});

const MODULE = 'apps/server/src/modules/crm/module.ts';
function project(extra: Record<string, string> = {}): Fixture {
  const made = makeProject({ files: { [MODULE]: CRM_MODULE, ...extra } });
  fixtures.push(made);
  return made;
}

async function ask(
  root: string,
  name: string,
  args: Record<string, unknown> = {},
  check: (rule?: string) => Promise<unknown> = async () => ({}),
) {
  const server = createMcpServer({ name: 'test', version: '0', tools: mcpTools({ root, check }) });
  const reply = Object(
    await server.handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
  );
  if (reply.error !== undefined) return { error: reply.error };
  const text: string = reply.result.content[0].text;
  return {
    isError: reply.result.isError === true,
    text,
    value: reply.result.isError === true ? undefined : JSON.parse(text),
  };
}

describe('MCP-04 the tools read the definitions of the project', () => {
  it('MCP-04 names the tools of section 22.1', () => {
    const names = mcpTools({ root: '.', check: async () => ({}) }).map((tool) => tool.name);
    expect(names).toEqual([
      'list_modules',
      'list_entities',
      'describe_entity',
      'list_permissions',
      'list_routes',
      'list_workflows',
      'recent_logs',
      'validate_entity',
      'run_check',
    ]);
  });

  it('MCP-04 list_modules and list_entities say what the project declares', async () => {
    const { root } = project();
    const modules = (await ask(root, 'list_modules')).value;
    expect(modules).toEqual([expect.objectContaining({ name: 'crm', entities: ['crm.Person'] })]);
    const entities = (await ask(root, 'list_entities')).value;
    expect(entities).toEqual([
      expect.objectContaining({
        name: 'crm.Person',
        table: 'crm_people',
        tenant: false,
        api: ['list', 'get', 'create', 'update', 'delete'],
      }),
    ]);
  });

  it('MCP-04 describe_entity gives the fields, their kinds and flags, and the permissions', async () => {
    const { root } = project();
    const entity = (await ask(root, 'describe_entity', { name: 'crm.Person' })).value;
    expect(entity.fields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'email', kind: 'email', unique: true }),
        expect.objectContaining({ name: 'name', kind: 'string', index: true, min: 1, max: 50 }),
      ]),
    );
    expect(entity.permissions).toEqual({ read: 'crm.person.read', create: 'crm.person.create' });
  });

  it('MCP-04 describe_entity for a name that is not one says which exist', async () => {
    const { root } = project();
    const reply = await ask(root, 'describe_entity', { name: 'crm.Nope' });
    expect(reply.isError).toBe(true);
    expect(reply.text).toContain('BK_MCP_UNKNOWN_ENTITY');
    expect(reply.text).toContain('crm.Person');
  });

  it('MCP-04 list_permissions says where each permission is used, and list_routes the routes with their access', async () => {
    const { root } = project();
    const permissions = (await ask(root, 'list_permissions')).value;
    expect(permissions).toEqual(
      expect.arrayContaining([{ permission: 'crm.person.read', used: expect.arrayContaining(['crm.Person read']) }]),
    );
    const routes = (await ask(root, 'list_routes')).value;
    expect(routes).toEqual(
      expect.arrayContaining([
        { method: 'GET', url: '/api/v1/crm/ping', access: 'public' },
        expect.objectContaining({ method: 'GET', access: 'crm.person.read' }),
      ]),
    );
  });

  it('MCP-04 list_workflows is empty for a project with none', async () => {
    const { root } = project();
    expect((await ask(root, 'list_workflows')).value).toEqual([]);
  });

  it('MCP-04 recent_logs reads the end of .bieberkit/dev.log, and only the errors when asked', async () => {
    const { root } = project();
    expect((await ask(root, 'recent_logs')).value).toEqual({
      available: false,
      hint: expect.stringContaining('bieberkit dev'),
    });
    mkdirSync(join(root, '.bieberkit'), { recursive: true });
    const lines = [
      ...Array.from({ length: 100 }, (_, index) => JSON.stringify({ level: 30, msg: `line ${index}` })),
      JSON.stringify({ level: 50, msg: 'boom' }),
      JSON.stringify({ level: 30, msg: 'after' }),
    ];
    writeFileSync(join(root, '.bieberkit', 'dev.log'), `${lines.join('\n')}\n`);
    const tail = (await ask(root, 'recent_logs', { lines: 3 })).value;
    expect(tail.lines).toEqual([lines[99], lines[100], lines[101]]);
    const errors = (await ask(root, 'recent_logs', { errors_only: true })).value;
    expect(errors.lines).toEqual([lines[100]]);
  });

  it('MCP-04 validate_entity says an entity file is good, and what is wrong with one that is not', async () => {
    const good = `import { defineEntity, f } from '@bieberkit/data';\nexport const Item = defineEntity({ name: 'crm.Item', table: 'crm_items', fields: { id: f.id(), name: f.string({ max: 20 }) } });\n`;
    const bad = `import { defineEntity, f } from '@bieberkit/data';\nexport const Item = defineEntity({ name: 'item', table: 'Items', fields: { name: f.string({ max: 20 }) } });\n`;
    const { root } = project({
      'apps/server/src/modules/crm/entities/item.ts': good,
      'apps/server/src/modules/crm/entities/bad.ts': bad,
    });
    expect(
      (await ask(root, 'validate_entity', { file: 'apps/server/src/modules/crm/entities/item.ts' })).value,
    ).toEqual({
      valid: true,
      entities: ['crm.Item'],
    });
    const invalid = (await ask(root, 'validate_entity', { file: 'apps/server/src/modules/crm/entities/bad.ts' })).value;
    expect(invalid).toMatchObject({ valid: false, code: 'DATA_ENTITY_INVALID' });
    expect(invalid.fix).toContain('module.Entity');
  });

  it('MCP-04 validate_entity refuses a file outside the project, and a file that is not source', async () => {
    const { root } = project({ 'README.md': 'x' });
    expect((await ask(root, 'validate_entity', { file: '../outside.ts' })).text).toContain('BK_MCP_PATH');
    expect((await ask(root, 'validate_entity', { file: 'README.md' })).text).toContain('BK_MCP_PATH');
    expect((await ask(root, 'validate_entity', { file: '/etc/passwd' })).text).toContain('BK_MCP_PATH');
  });

  it('MCP-04 run_check gives the answer of bieberkit check, for the rule that is asked', async () => {
    const { root } = project();
    const seen: (string | undefined)[] = [];
    const answer = await ask(root, 'run_check', { rule: 'headers' }, async (rule) => {
      seen.push(rule);
      return { ok: true };
    });
    expect(answer.value).toEqual({ ok: true });
    expect(seen).toEqual(['headers']);
  });
});

function run(root: string, argv: string[], env: Record<string, string> = {}) {
  const input = new PassThrough();
  const output = new PassThrough();
  const errors: string[] = [];
  const runner = createRunner({
    name: 'bieberkit',
    version: '0.0.0',
    commands: [mcpCommand({ check: async () => ({}), input, output })],
  });
  const done = runner(['mcp', ...argv, '--json'], {
    stdout: (t) => errors.push(t),
    stderr: (t) => errors.push(t),
    cwd: root,
    env,
  });
  return { input, output, errors, done };
}

describe('AI-04 bieberkit mcp is a tool of development', () => {
  it('AI-04 serves a client on stdio until its input ends', async () => {
    const { root } = project();
    const session = run(root, []);
    session.input.write('{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n');
    session.input.end();
    expect(await session.done).toBe(0);
    session.output.end();
    const lines = (await session.output.toArray()).join('').trim().split('\n');
    expect(JSON.parse(lines[0] ?? '{}').result.tools).toHaveLength(9);
  });

  it('AI-04 refuses to start in production, from the environment or from .env, with BK_MCP_PRODUCTION', async () => {
    const { root } = project({ '.env': 'APP_ENV=production\n' });
    const fromFile = run(root, []);
    expect(await fromFile.done).toBe(1);
    expect(fromFile.errors.join('')).toContain('BK_MCP_PRODUCTION');
    const other = project();
    const fromEnv = run(other.root, [], { APP_ENV: 'production' });
    expect(await fromEnv.done).toBe(1);
    expect(fromEnv.errors.join('')).toContain('BK_MCP_PRODUCTION');
  });

  it('AI-04 refuses a port that is not one, and a host at all: the flag --host does not exist', async () => {
    const { root } = project();
    expect(await run(root, ['--port', 'abc']).done).toBe(2);
    expect(await run(root, ['--host', '0.0.0.0']).done).toBe(2);
  });
});
