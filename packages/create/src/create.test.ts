/**
 * BieberKit
 *
 * @file        packages/create/src/create.test.ts
 * @description Tests of create-bieberkit: the files of a new project, the choices and where they come from, the graph that is resolved before anything is written, and the install and the first commit (section 5.1, section 6, section 23.7).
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

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { afterEach, describe, expect, it } from 'vitest';
import { definePlugin, env, parseEnvFile, readCoreEnv, toManifest } from '@bieberkit/core';
import { createCommand } from './commands/create.ts';
import type { CreateDeps } from './commands/create.ts';
import { createRunner } from './kit/run.ts';
import type { Prompts } from './kit/command.ts';
import { CANCEL, scriptedPrompts } from './kit/scripted.ts';
import type { Exec } from './scaffold/run.ts';
import type { PluginIndex, Template } from './scaffold/templates.ts';

const folders: string[] = [];
afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});
const workdir = (): string => {
  const made = mkdtempSync(join(tmpdir(), 'bk-create-'));
  folders.push(made);
  return made;
};

/** The files of the skills that ship (`skills/<name>/`, not the README): each is written twice, to .agents and to .claude. */
const shippedSkillFiles = (): number => {
  const shipped = fileURLToPath(new URL('../../../skills', import.meta.url));
  return readdirSync(shipped, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .reduce((sum, entry) => sum + listing(join(shipped, entry.name)).length, 0);
};

const AUTHOR = 'Ada Lovelace <ada@example.com>';
const GIT = { name: 'Git Person', email: 'git@example.com' };

function counter(): () => string {
  let n = 0;
  return () => `secret-${String((n += 1)).padStart(3, '0')}`;
}

interface RunOptions {
  readonly deps?: CreateDeps;
  readonly prompts?: Prompts;
}

async function create(cwd: string, argv: string[], options: RunOptions = {}) {
  const calls: { file: string; args: readonly string[]; cwd: string }[] = [];
  const exec: Exec = async (file, args, where) => {
    calls.push({ file, args, cwd: where });
  };
  const run = createRunner({
    name: 'create-bieberkit',
    version: '0.0.0',
    commands: [
      createCommand({
        exec,
        gitUser: () => GIT,
        random: counter(),
        now: () => new Date('2026-05-01T00:00:00Z'),
        framework: '1.2.3',
        ...options.deps,
      }),
    ],
    single: 'create',
  });
  const out: string[] = [];
  const err: string[] = [];
  const code = await run(argv, {
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
    cwd,
    ...(options.prompts === undefined ? {} : { prompts: options.prompts }),
  });
  const parsed: unknown = argv.includes('--json') ? JSON.parse(out[0] ?? '{}') : undefined;
  const json = typeof parsed === 'object' && parsed !== null ? Object.fromEntries(Object.entries(parsed)) : {};
  return {
    code,
    out: out.join(''),
    err: err.join(''),
    calls,
    json,
    data: Object(json['data']),
    error: Object(json['error']),
  };
}

const read = (cwd: string, path: string): string => readFileSync(join(cwd, path), 'utf8');
const listing = (root: string, prefix = ''): string[] =>
  readdirSync(join(root, prefix), { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? listing(root, `${prefix}${entry.name}/`) : [`${prefix}${entry.name}`]))
    .toSorted();

describe('section 6 the files of a new project', () => {
  it('6 --yes makes a blank project on SQLite with the files of section 4.2, and says what to do next', async () => {
    const cwd = workdir();
    const { code, data, out } = await create(cwd, ['demo', '--yes', '--no-install', '--no-git', '--json']);
    expect(code).toBe(0);
    // The skills have their own test: they are many, and each has references.
    expect(listing(join(cwd, 'demo')).filter((file) => !/^\.(agents|claude)\/skills\//.test(file))).toEqual(
      [
        '.dockerignore',
        '.env',
        '.env.example',
        '.env.production.example',
        '.gitignore',
        'AGENTS.md',
        'CLAUDE.md',
        'Dockerfile',
        'apps/admin/index.html',
        'apps/admin/package.json',
        'apps/admin/src/admin.d.ts',
        'apps/admin/src/main.tsx',
        'apps/admin/tsconfig.json',
        'apps/admin/vite.config.ts',
        'apps/server/package.json',
        'apps/server/src/main.ts',
        'bieberkit.config.ts',
        'compose.prod.yaml',
        'compose.yaml',
        'deploy/Caddyfile',
        'deploy/backup.mjs',
        'deploy/image.mjs',
        'deploy/upload.sh',
        'data/.gitkeep',
        'package.json',
        'pnpm-workspace.yaml',
        'tsconfig.json',
      ].toSorted(),
    );
    expect(data).toMatchObject({
      name: 'demo',
      dialect: 'sqlite',
      template: 'blank',
      files: 27 + 2 * shippedSkillFiles(),
      installed: false,
      git: 'skipped',
      next: ['cd demo', 'pnpm install', 'pnpm exec bieberkit generate', 'pnpm dev'],
    });
    expect(out).toContain('"ok":true');
  });

  it('23.7 every file that has comments carries the header of the project, with its own path, its author and its license', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git', '--author', AUTHOR, '--license', 'MIT']);
    const config = read(cwd, 'demo/bieberkit.config.ts');
    expect(config).toContain(' * demo\n');
    expect(config).toContain('@file        bieberkit.config.ts');
    expect(config).toContain(`@author      ${AUTHOR}`);
    expect(config).toContain('@copyright   Copyright (c) 2026 Ada Lovelace');
    expect(config).toContain('@license     MIT');
    expect(read(cwd, 'demo/compose.yaml').startsWith('# demo\n#\n# @file        compose.yaml')).toBe(true);
    expect(read(cwd, 'demo/AGENTS.md').startsWith('<!--\n  demo\n')).toBe(true);
    expect(read(cwd, 'demo/apps/server/src/main.ts')).toContain('@file        apps/server/src/main.ts');
  });

  it('6 the config names the project, the dialect and the plugins in boot order', async () => {
    const cwd = workdir();
    await create(cwd, [
      'demo',
      '--db',
      'postgres',
      '--template',
      'blank',
      '--no-install',
      '--no-git',
      '--author',
      AUTHOR,
    ]);
    const config = read(cwd, 'demo/bieberkit.config.ts');
    expect(config).toContain("name: 'demo'");
    expect(config).toContain("database: { dialect: 'postgres' }");
    expect(config).toContain("tenancy: { mode: 'single' }");
    // Each plugin after the ones that it requires: `roles` before `users`.
    expect(config.indexOf("'@bieberkit/plugin-roles'")).toBeGreaterThan(0);
    expect(config.indexOf("'@bieberkit/plugin-roles'")).toBeLessThan(config.indexOf("'@bieberkit/plugin-users'"));
    expect(config).toContain("'@bieberkit/plugin-media'");
  });

  it('12 .env gives the administrator of the blank template a password of its own, and .env.example never shows it', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    const dotenv = read(cwd, 'demo/.env');
    const password = /^USERS_ADMIN_PASSWORD=(.+)$/m.exec(dotenv)?.[1] ?? '';
    expect(password).not.toBe('');
    // A key that has a default is written with it, and not left empty.
    expect(dotenv).toContain('USERS_ADMIN_EMAIL=admin@example.com');
    expect([`APP_KEY=${password}`, `AUTH_SECRET=${password}`].some((line) => dotenv.includes(line))).toBe(false);
    expect(read(cwd, 'demo/.env.example')).not.toContain(password);
    expect(() => readCoreEnv(parseEnvFile(dotenv))).not.toThrow();
  });

  it('6 .env has fresh secrets and the development defaults, and passes the validation of core', async () => {
    for (const db of ['sqlite', 'postgres', 'mysql']) {
      const cwd = workdir();
      await create(cwd, ['demo', '--yes', '--db', db, '--no-install', '--no-git']);
      const dotenv = read(cwd, 'demo/.env');
      expect(dotenv).toContain('APP_KEY=secret-001');
      expect(dotenv).toContain('AUTH_SECRET=secret-002');
      for (const line of [
        'QUEUE_DRIVER=sync',
        'CACHE_DRIVER=file',
        'STORAGE_DISK=local',
        'MAIL_DRIVER=log',
        `DB_CONNECTION=${db}`,
      ])
        expect(dotenv).toContain(line);
      // The environment that the scaffolder wrote is one that core accepts.
      expect(() => readCoreEnv(parseEnvFile(dotenv))).not.toThrow();
    }
  });

  it('CFG-06 .env.example has every key and never a secret, and .env is not committed', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    const example = read(cwd, 'demo/.env.example');
    expect(example).toContain('DATABASE_URL=\n');
    expect(example).toContain('APP_KEY=\n');
    expect(example).not.toContain('secret-0');
    expect(read(cwd, 'demo/.gitignore')).toMatch(/^\.env$/m);
  });

  it('6 the database decides the url, the compose services and the supply chain settings', async () => {
    const sqlite = workdir();
    await create(sqlite, ['demo', '--yes', '--no-install', '--no-git']);
    expect(read(sqlite, 'demo/.env')).toContain('DATABASE_URL=./data/app.db');
    expect(read(sqlite, 'demo/compose.yaml')).not.toContain('image: postgres');
    expect(read(sqlite, 'demo/pnpm-workspace.yaml')).toContain('better-sqlite3: true');
    const postgres = workdir();
    await create(postgres, ['my-app', '--db', 'postgres', '--yes', '--no-install', '--no-git']);
    expect(read(postgres, 'my-app/.env')).toContain('DATABASE_URL=postgres://my_app:my_app@localhost:5432/my_app');
    expect(read(postgres, 'my-app/compose.yaml')).toContain('image: postgres:15');
    expect(read(postgres, 'my-app/compose.yaml')).toContain('allkeys-lru');
    expect(read(postgres, 'my-app/pnpm-workspace.yaml')).not.toContain('better-sqlite3');
    const mysql = workdir();
    await create(mysql, ['demo', '--db', 'mysql', '--yes', '--no-install', '--no-git']);
    expect(read(mysql, 'demo/compose.yaml')).toContain('image: mysql:8.4');
    for (const root of [sqlite, postgres, mysql]) {
      const workspace = read(root, `${readdirSync(root)[0]}/pnpm-workspace.yaml`);
      for (const setting of [
        'minimumReleaseAge: 10080',
        'trustPolicy: no-downgrade',
        'strictDepBuilds: true',
        'saveExact: true',
      ])
        expect(workspace).toContain(setting);
    }
  });

  it('UI-38 the workspace holds the plugins of the project, and its type check reads their sources, the screens apart', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    expect(read(cwd, 'demo/pnpm-workspace.yaml')).toContain("  - 'plugins/*'\n");
    const config = JSON.parse(read(cwd, 'demo/tsconfig.json'));
    expect(config.include).toContain('plugins/*/src/**/*.ts');
    // The screens of a plugin need the DOM and JSX: each has a tsconfig of its own.
    expect(config.exclude).toContain('plugins/*/src/admin');
  });

  // pnpm otherwise gives the server the instance of a plugin that apps/admin resolved, with React and Ant Design, which then go into
  // the image of the server. `pnpm test:acceptance` shows the image without them.
  it('UI-38 keeps the packages of the screens out of the server: pnpm does not join its plugins with those of the admin', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    expect(read(cwd, 'demo/pnpm-workspace.yaml')).toContain('\ndedupePeerDependents: false\n');
  });

  it('AI-01 AGENTS.md of a new project is short, and CLAUDE.md is one line that points to it', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    const agents = read(cwd, 'demo/AGENTS.md').replace(/^<!--[\s\S]*?-->\n/, '');
    expect(agents.split('\n').length).toBeLessThan(70);
    expect(agents).toContain('node_modules/@bieberkit/core/docs/llms.txt');
    expect(agents).toContain('.agents/skills/');
    expect(agents).toContain('bieberkit-start-here');
    const claude = read(cwd, 'demo/CLAUDE.md')
      .replace(/^<!--[\s\S]*?-->\n/, '')
      .trim();
    expect(claude).toBe('@AGENTS.md');
  });

  it('22.1 a new project has every skill of the framework with its references, in .agents/skills and mirrored in .claude/skills, with the header of the project', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    const shipped = fileURLToPath(new URL('../../../skills', import.meta.url));
    const names = readdirSync(shipped, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .toSorted();
    expect(names.length).toBeGreaterThanOrEqual(14);
    expect(names).toContain('bieberkit-start-here');
    for (const name of names) {
      const files = listing(join(shipped, name)).filter((file) => file.endsWith('.md'));
      expect(files).toContain('SKILL.md');
      for (const root of ['.agents/skills', '.claude/skills']) {
        expect(listing(join(cwd, 'demo', root, name))).toEqual(listing(join(shipped, name)));
        for (const file of files) {
          const path = `${root}/${name}/${file}`;
          const text = read(cwd, `demo/${path}`);
          const afterFront = file === 'SKILL.md' ? text.slice(text.indexOf('\n---\n') + 5).trimStart() : text;
          expect(file !== 'SKILL.md' || text.startsWith(`---\nname: ${name}\ndescription: `)).toBe(true);
          expect(afterFront.startsWith('<!--\n  demo\n')).toBe(true);
          expect(afterFront).toContain(`@file        ${path}\n`);
          expect(afterFront).not.toContain('Bieber Kieu');
        }
      }
    }
  });

  it('MOD-19 AGENTS.md of a new project says where the files of a module and of a plugin go, and how to make them', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    const agents = read(cwd, 'demo/AGENTS.md');
    for (const folder of [
      'entities/',
      'services/',
      'routes/',
      'actions/',
      'jobs/',
      'events/',
      'admin/pages/',
      'admin/lib/',
    ])
      expect(agents).toContain(folder);
    for (const command of ['make:module', 'make:entity', 'make:job', 'make:plugin', 'bieberkit check layout'])
      expect(agents).toContain(command);
  });

  it('MOD-19 AGENTS.md of a new project says to fix small problems unasked, and what is not small', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    const agents = read(cwd, 'demo/AGENTS.md');
    const section = agents.slice(agents.indexOf('## Fix small problems without being asked'));
    expect(section.startsWith('## Fix')).toBe(true);
    for (const kept of [
      'authentication',
      'authorization',
      'tenant',
      'deploy',
      'dependency',
      'stored data',
      'Reproduce it first',
      'node_modules',
      'merging, pushing',
    ])
      expect(section).toContain(kept);
  });

  it('6 a scoped name makes a folder without the scope, and the packages pin the version of the framework', async () => {
    const cwd = workdir();
    await create(cwd, ['@team/crm-app', '--yes', '--no-install', '--no-git']);
    const server = JSON.parse(read(cwd, 'crm-app/apps/server/package.json'));
    expect(server.name).toBe('crm-app-server');
    expect(server.dependencies['@bieberkit/core']).toBe('1.2.3');
    expect(server.dependencies['@bieberkit/server']).toBe('1.2.3');
    expect(JSON.parse(read(cwd, 'crm-app/package.json'))).toMatchObject({
      name: '@team/crm-app',
      devDependencies: { bieberkit: '1.2.3', '@bieberkit/testing': '1.2.3' },
    });
  });

  it('IO-01 a new project has the reader of XLSX, at the version that the framework is tested with', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    const server = JSON.parse(read(cwd, 'demo/apps/server/package.json'));
    const tested = JSON.parse(readFileSync(new URL('../../transfer/package.json', import.meta.url), 'utf8'));
    expect(server.dependencies['read-excel-file']).toBe(tested.devDependencies['read-excel-file']);
  });

  it('4.2 the root declares what bieberkit.config.ts and the editor need: core, and the types of Node.js', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    const root = JSON.parse(read(cwd, 'demo/package.json'));
    expect(root.devDependencies['@bieberkit/core']).toBe('1.2.3');
    expect(root.devDependencies['@types/node']).toMatch(/^\d+\.\d+\.\d+$/);
    expect(JSON.parse(read(cwd, 'demo/tsconfig.json')).compilerOptions.types).toEqual(['node']);
  });

  it('UI-38 the root declares data, which a made migration imports from the migrations folder of the root', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    // A migration begins with `import { Migration } from '@bieberkit/data/migration'`, and pnpm resolves nothing undeclared.
    expect(JSON.parse(read(cwd, 'demo/package.json')).devDependencies['@bieberkit/data']).toBe('1.2.3');
  });

  it('23.7 a known license writes its LICENSE with the year and the holder, UNLICENSED and an unknown one write none', async () => {
    const mit = workdir();
    await create(mit, ['demo', '--yes', '--license', 'MIT', '--author', AUTHOR, '--no-install', '--no-git']);
    expect(read(mit, 'demo/LICENSE')).toContain('Copyright (c) 2026 Ada Lovelace');
    const apache = workdir();
    await create(apache, ['demo', '--yes', '--license', 'Apache-2.0', '--no-install', '--no-git']);
    const repoLicense = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'LICENSE'),
      'utf8',
    );
    expect(read(apache, 'demo/LICENSE').trimEnd()).toBe(repoLicense.trimEnd());
    for (const license of ['UNLICENSED', 'GPL-3.0-only']) {
      const cwd = workdir();
      await create(cwd, ['demo', '--yes', '--license', license, '--no-install', '--no-git']);
      expect(existsSync(join(cwd, 'demo/LICENSE'))).toBe(false);
    }
  });
});

/** An exec whose pnpm install is refused, as it is for a version younger than minimumReleaseAge. */
const tooYoung: Exec = async (file) => {
  if (file === 'pnpm')
    throw Object.assign(new Error('Command failed: pnpm install\nlots of output'), {
      stderr: 'Progress: resolved 1\nERR_PNPM_NO_MATURE_MATCHING_VERSION create-bieberkit@0.2.0 is too young\n',
    });
};

describe('section 5.1 the choices', () => {
  it('5.1 without --yes and with nobody to ask, the command lists every flag that is missing, exit code 2', async () => {
    const cwd = workdir();
    const { code, error } = await create(cwd, ['demo', '--json', '--no-install', '--no-git'], {
      deps: { gitUser: () => ({}) },
    });
    expect(code).toBe(2);
    expect(error.code).toBe('BK_CREATE_CHOICE_NEEDED');
    expect(error.message).toContain('--db');
    expect(error.message).toContain('--template');
    expect(error.message).toContain('--author');
    expect(error.fix).toContain('--yes');
    expect(existsSync(join(cwd, 'demo'))).toBe(false);
  });

  it('5.1 --yes and --json never ask, even with a person at the terminal', async () => {
    const json = scriptedPrompts([]);
    const { data } = await create(workdir(), ['demo', '--no-install', '--no-git', '--json'], { prompts: json });
    expect(json.asked).toEqual([]);
    expect(data.dialect).toBeUndefined();
    const yes = scriptedPrompts([]);
    await create(workdir(), ['demo', '--yes', '--no-install', '--no-git'], { prompts: yes });
    expect(yes.asked).toEqual([]);
  });

  it('6 a person at the terminal is asked in order, sees a summary, and gets the project', async () => {
    const cwd = workdir();
    const prompts = scriptedPrompts(['mysql', 'blank', [], true, 'MIT', true, true, true]);
    const { code, out } = await create(cwd, ['demo'], { prompts });
    expect(code).toBe(0);
    expect(prompts.asked).toEqual([
      'Which database?',
      'Which template?',
      'Extra plugins?',
      'Include the admin app?',
      'License?',
      'Run pnpm install?',
      'Create a git repository?',
      'Create the project?',
    ]);
    expect(prompts.shown[0]).toBe('create-bieberkit 1.2.3');
    expect(prompts.notes['Summary']).toContain('MySQL');
    expect(prompts.notes['Summary']).toContain('blank');
    expect(prompts.shown).toEqual(expect.arrayContaining(['Writing files', 'Installing dependencies', 'Next steps']));
    expect(prompts.shown.at(-1)).toBe('Done. Happy building!');
    expect(out).toBe('');
    expect(read(cwd, 'demo/bieberkit.config.ts')).toContain("dialect: 'mysql'");
    expect(read(cwd, 'demo/LICENSE')).toContain('MIT License');
  });

  it('6 with several templates the person picks one, and the extra plugins are those of the dialect on top of it', async () => {
    const cwd = workdir();
    const blank = { name: 'blank', description: 'Nothing on top.', plugins: [] };
    const crm = { name: 'crm', description: 'Customers and deals.', plugins: [] };
    const prompts = scriptedPrompts(['postgres', 'crm', [], true, 'UNLICENSED', false, false, true]);
    await create(cwd, ['demo'], { prompts, deps: { templates: { blank, crm } } });
    expect(prompts.asked.slice(0, 3)).toEqual(['Which database?', 'Which template?', 'Extra plugins?']);
    expect(prompts.notes['Summary']).toContain('crm');
  });

  it('5.1 another license is typed as an SPDX identifier', async () => {
    const cwd = workdir();
    const prompts = scriptedPrompts(['sqlite', 'blank', [], true, 'other', 'BSD-3-Clause', false, false, true]);
    await create(cwd, ['demo'], { prompts });
    expect(prompts.asked).toContain('SPDX identifier?');
    expect(read(cwd, 'demo/bieberkit.config.ts')).toContain("license: 'BSD-3-Clause'");
  });

  it('5.1 a missing name is asked, and a folder that is not empty is refused at the prompt', async () => {
    const cwd = workdir();
    const fresh = scriptedPrompts(['fresh', 'sqlite', 'blank', [], true, 'UNLICENSED', false, false, true]);
    await create(cwd, [], { prompts: fresh });
    expect(fresh.asked[0]).toBe('Project name?');
    expect(existsSync(join(cwd, 'fresh/bieberkit.config.ts'))).toBe(true);
    const taken = await create(cwd, [], { prompts: scriptedPrompts(['fresh']) });
    expect(taken.err).toContain('The folder fresh exists and is not empty.');
  });

  it('5.1 without a name and with nobody to ask, <name> is in the list of what is missing', async () => {
    const { code, error } = await create(workdir(), ['--json', '--db', 'sqlite', '--template', 'blank']);
    expect([code, error.code]).toEqual([2, 'BK_CREATE_CHOICE_NEEDED']);
    expect(error.message).toContain('<name>');
  });

  it('6 a cancel at the summary writes nothing, exit 1', async () => {
    const cwd = workdir();
    const prompts = scriptedPrompts(['sqlite', 'blank', [], true, 'UNLICENSED', true, true, CANCEL]);
    const { code, err } = await create(cwd, ['demo'], { prompts });
    expect(code).toBe(1);
    expect(err).toContain('error[BK_CANCELLED]');
    expect(existsSync(join(cwd, 'demo'))).toBe(false);
  });

  it('6 a failed install says why, with the end of what pnpm printed', async () => {
    const { data } = await create(workdir(), ['demo', '--yes', '--no-git', '--json'], { deps: { exec: tooYoung } });
    expect(data.problems[0]).toContain('ERR_PNPM_NO_MATURE_MATCHING_VERSION create-bieberkit@0.2.0 is too young');
  });

  it('6 a person whose task is stopped stops its program: the install is given the signal of the task', async () => {
    const signals: (AbortSignal | undefined)[] = [];
    const exec: Exec = async (_file, _args, _cwd, signal) => {
      signals.push(signal);
    };
    const prompts = scriptedPrompts(['sqlite', 'blank', [], true, 'UNLICENSED', true, true, true]);
    await create(workdir(), ['demo'], { prompts, deps: { exec } });
    expect(signals.length).toBeGreaterThan(1);
    expect(signals.every((signal) => signal instanceof AbortSignal)).toBe(true);
  });

  it('5.1 a name given on the command line whose folder is not empty is asked again before the other questions', async () => {
    const cwd = workdir();
    mkdirSync(join(cwd, 'taken'));
    writeFileSync(join(cwd, 'taken/file'), 'x');
    const prompts = scriptedPrompts(['fresh', 'sqlite', 'blank', [], true, 'UNLICENSED', false, false, true]);
    await create(cwd, ['taken'], { prompts });
    expect(prompts.asked[0]).toBe('Project name?');
    expect(existsSync(join(cwd, 'fresh/bieberkit.config.ts'))).toBe(true);
  });

  it('6 a failing install stops its spinner, and the problem is reported, exit 1', async () => {
    const cwd = workdir();
    const prompts = scriptedPrompts(['sqlite', 'blank', [], true, 'UNLICENSED', true, false, true]);
    const { code } = await create(cwd, ['demo'], { prompts, deps: { exec: failingInstall } });
    expect(code).toBe(1);
    expect(prompts.notes['Problems']).toMatch(/^pnpm install failed: network is down\nRun it/);
  });

  it('5.1 the author comes from the flag, then from git config', async () => {
    const withFlag = workdir();
    await create(withFlag, ['demo', '--yes', '--author', AUTHOR, '--no-install', '--no-git']);
    expect(read(withFlag, 'demo/bieberkit.config.ts')).toContain(`author: '${AUTHOR}'`);
    const fromGit = workdir();
    await create(fromGit, ['demo', '--yes', '--no-install', '--no-git']);
    expect(read(fromGit, 'demo/bieberkit.config.ts')).toContain("author: 'Git Person <git@example.com>'");
  });

  it.each([
    ['a name that npm refuses', ['Demo App', '--yes'], 'BK_CREATE_NAME_INVALID'],
    ['a database that does not exist', ['demo', '--yes', '--db', 'oracle'], 'BK_CREATE_DB_INVALID'],
    ['a template that does not exist', ['demo', '--yes', '--template', 'unknown'], 'BK_CREATE_TEMPLATE_UNKNOWN'],
    ['an author that is not Name <email>', ['demo', '--yes', '--author', 'Ada'], 'BK_CREATE_AUTHOR_INVALID'],
    ['a license that is not SPDX', ['demo', '--yes', '--license', 'my license'], 'BK_CREATE_LICENSE_INVALID'],
    [
      'a plugin that is not known',
      ['demo', '--yes', '--plugins', '@bieberkit/plugin-ghost'],
      'BK_CREATE_PLUGIN_UNKNOWN',
    ],
  ])('5.1 %s is a usage error with its code, and nothing is written', async (_name, argv, code) => {
    const cwd = workdir();
    const result = await create(cwd, [...argv, '--no-install', '--no-git', '--json']);
    expect([result.code, result.error.code]).toEqual([2, code]);
    expect(readdirSync(cwd)).toEqual([]);
  });

  it('6 a folder that is not empty is refused and left as it was', async () => {
    const cwd = workdir();
    mkdirSync(join(cwd, 'demo'));
    writeFileSync(join(cwd, 'demo/keep.txt'), 'mine');
    const { code, error } = await create(cwd, ['demo', '--yes', '--no-install', '--no-git', '--json']);
    expect([code, error.code]).toEqual([2, 'BK_CREATE_TARGET_NOT_EMPTY']);
    expect(readdirSync(join(cwd, 'demo'))).toEqual(['keep.txt']);
  });

  it('6 an empty folder is fine', async () => {
    const cwd = workdir();
    mkdirSync(join(cwd, 'demo'));
    expect((await create(cwd, ['demo', '--yes', '--no-install', '--no-git'])).code).toBe(0);
  });

  it('§12 creates the CMS starter with its default site, editorial plugins, menu and seed', async () => {
    const cwd = workdir();
    const { code, out } = await create(cwd, ['demo', '--template', 'cms', '--yes', '--no-install', '--no-git']);
    expect(code).toBe(0);
    expect(out).toContain('pnpm exec bieberkit db:seed');
    const config = read(cwd, 'demo/bieberkit.config.ts');
    for (const plugin of ['pages', 'categories', 'tags', 'menus', 'seo', 'theme', 'redirects']) {
      expect(config).toContain(`@bieberkit/plugin-${plugin}`);
    }
    expect(config).toContain('admin: { menu:');
    const seed = read(cwd, 'demo/apps/server/src/seed.ts');
    expect(seed).toContain('seedPublication');
    expect(seed).toContain('seedMainMenu');
    expect(read(cwd, 'demo/apps/site/src/theme.tsx')).toContain('@bieberkit/plugin-theme/site');
  });

  it('SITE-01 --site scaffolds a standalone SSR app without data store dependencies', async () => {
    const cwd = workdir();
    const { data } = await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git', '--json']);
    expect(data.notes).toEqual([]);
    const site = JSON.parse(read(cwd, 'demo/apps/site/package.json'));
    expect(site).toMatchObject({
      name: 'demo-site',
      private: true,
      scripts: { start: 'node .output/server/index.mjs' },
      dependencies: { '@tanstack/react-start': expect.any(String) },
      devDependencies: { nitro: expect.any(String), srvx: '1.0.8' },
    });
    expect(Object.keys(site.dependencies).toSorted()).toEqual([
      '@bieberkit/content',
      '@bieberkit/core',
      '@bieberkit/site-kit',
      '@tanstack/react-router',
      '@tanstack/react-start',
      'react',
      'react-dom',
    ]);
    expect(read(cwd, 'demo/apps/site/vite.config.ts')).toContain('nitro(');
    expect(read(cwd, 'demo/apps/site/vite.config.ts')).toContain("entry: './src/node-runtime.ts'");
    expect(JSON.parse(read(cwd, 'demo/tsconfig.json')).exclude).toContain('apps/site');
    expect(read(cwd, 'demo/.env')).toContain('SITE_SERVICE_TOKEN=secret-');
    expect(read(cwd, 'demo/.gitignore')).toContain('.output');
    const dockerfile = read(cwd, 'demo/apps/site/Dockerfile');
    expect(dockerfile).toMatch(/FROM dhi\.io\/node:26@sha256:[a-f0-9]{64}/);
    expect(dockerfile).toContain('COPY --from=build /app/apps/site/.output/ ./');
    expect(dockerfile).toContain('ENTRYPOINT ["node", "server/index.mjs"]');
    expect(dockerfile).toContain('RUN pnpm exec bieberkit client:generate');
    expect(read(cwd, 'demo/.dockerignore')).toContain('**/.output');
    expect(read(cwd, 'demo/deploy/Caddyfile')).toContain('health_uri /health\n\t\t\thealth_interval 2s');
    const compose = read(cwd, 'demo/compose.prod.yaml');
    expect(compose).toContain('dockerfile: apps/site/Dockerfile');
    const siteService = compose.split('\n  site:\n')[1]?.split(/\n  [\w-]+:\n/)[0];
    expect(siteService).toContain('web: { condition: service_healthy }');
    expect(siteService).toContain('worker: { condition: service_started }');
    expect(siteService).toContain('read_only: true');
    expect(siteService).not.toMatch(/env_file:|ports:|volumes:|DATABASE_URL|REDIS_URL/);
  });

  it('SITE-02 wires localized content routes to the generated composition client', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const composition = read(cwd, 'demo/apps/site/src/composition.ts');
    expect(composition).toContain('packages/client/src/index.ts');
    expect(composition).toContain('getSitePagesBySlug');
    expect(read(cwd, 'demo/apps/site/src/routes/$locale.$slug.tsx')).toContain('loadPage(');
    expect(read(cwd, 'demo/apps/site/src/page.tsx')).toContain('renderContent(');
  });

  it('SITE-15 generates localized forms, an API route and a submission service only with a site', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const root = 'demo/apps/server/src/modules/forms/';
    expect(read(cwd, root + 'routes/index.ts')).toContain("url: '/api/v1/site/forms/:kind'");
    expect(read(cwd, root + 'services/submit.ts')).toContain('limitActor(');
    expect(read(cwd, root + 'services/submit.ts')).toContain("if (website.trim() !== '') return");
    expect(read(cwd, root + 'entities/submission.ts')).toContain('.pii()');
    expect(read(cwd, 'demo/apps/site/src/forms.tsx')).toContain('postSiteFormsByKind(');
    expect(read(cwd, 'demo/apps/site/src/forms.tsx')).toContain('name="website"');
    expect(read(cwd, 'demo/apps/site/src/routes/$locale.forms.$kind.tsx')).toContain('PublicForm');
    await create(cwd, ['no-site', '--yes', '--no-install', '--no-git']);
    expect(existsSync(join(cwd, 'no-site/apps/server/src/modules/forms'))).toBe(false);
  });

  it('SITE-16 enables the privacy plugin and gates scripts behind stored choices', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const manifest = JSON.parse(read(cwd, 'demo/apps/server/package.json'));
    expect(manifest.dependencies).toHaveProperty('@bieberkit/plugin-privacy');
    const site = 'demo/apps/site/src/';
    expect(read(cwd, site + 'optional-scripts.ts')).toContain('{ analytics: [], marketing: [] }');
    const banner = read(cwd, site + 'consent.tsx');
    expect(banner).toContain('getPrivacyConsent()');
    expect(banner).toContain('postPrivacyConsent(');
    expect(read(cwd, site + 'routes/__root.tsx')).toContain('{consentEnabled && <ConsentBanner locale={locale} />}');
  });

  it('CMS-UX-08 connects CMS content, forms and status documents to localized site chrome', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--template', 'cms', '--yes', '--no-install', '--no-git']);
    const site = 'demo/apps/site/src/';

    for (const file of ['page.tsx', 'forms.tsx', 'error-page.tsx', 'maintenance.server.tsx']) {
      expect.soft(read(cwd, site + file), file).toMatch(/<SiteLayout\b[^>]*\blocale=\{locale\}/);
    }
    const formRoute = read(cwd, site + 'routes/$locale.forms.$kind.tsx');
    expect(formRoute).toContain("'cache-control': 'private, no-store'");

    const statusDocument = read(cwd, site + 'maintenance.server.tsx');
    expect(statusDocument).toContain('status: 503');
    expect(statusDocument).toContain('status: 500');
    expect(statusDocument).toContain("'retry-after': String(policy.retryAfter)");
    expect(statusDocument).toContain("headers.set('cache-control', 'private, no-store')");
    expect(statusDocument).toMatch(/<link\b[^>]*rel="stylesheet"[^>]*href=\{themeStyles\}/);
    expect(statusDocument).not.toContain('<Scripts');
    const preview = read(cwd, site + 'routes/preview.tsx');
    expect(preview).toMatch(/<Page\b[^>]*\blocale=\{locale\}/);
    expect(preview).toContain('<link rel="stylesheet" href={siteStyles} />');
    expect(preview).toContain('themeStyles !== undefined && <link rel="stylesheet" href={themeStyles} />');
    expect(preview).toMatch(/<SiteLayout\b[^>]*\blocale=\{locale\}/);
    expect(preview).not.toContain('<Scripts');
  });

  it('CMS-UX-08 generates a distinct consent surface with independent choices', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--template', 'cms', '--yes', '--no-install', '--no-git']);
    const banner = read(cwd, 'demo/apps/site/src/consent.tsx');

    expect(banner).toContain('requested.every((purpose) => consent[purpose])');
    expect(banner).toContain('window.location.reload()');
    expect(banner).toMatch(/<aside\b[^>]*className="[^"]*consent[^"]*"[^>]*>/);
    expect(banner).toContain('<fieldset');
    expect(banner).toContain('checked={choices[purpose]}');
  });

  it('API-12 uses the service token only on the generated site server and resets headers at the proxy', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const root = 'demo/apps/site/src/';
    const api = read(cwd, root + 'api.server.ts');
    expect(api).toContain('SITE_SERVICE_TOKEN');
    expect(api).toContain("'x-bk-visitor-ip'");
    expect(api).toContain("redirect: 'error'");
    const config = read(cwd, 'demo/apps/site/vite.config.ts');
    expect(config).toContain("devProxy: { '/api/**':");
    expect(config).toContain("headers: { 'x-bk-site-token': '', 'x-bk-visitor-ip': '' }");
    expect(read(cwd, root + 'composition.ts')).toContain('.server(siteServerClient)');
    const caddy = read(cwd, 'demo/deploy/Caddyfile');
    expect(caddy).toContain('header_up -X-Bk-Site-Token');
    expect(caddy).toContain('header_up -X-Bk-Visitor-IP');
    expect(caddy).toContain('header_up X-Bk-Visitor-IP {client_ip}');
    expect(read(cwd, 'demo/compose.prod.yaml')).toContain('SITE_SERVICE_TOKEN: ${SITE_SERVICE_TOKEN:?');
    expect(read(cwd, 'demo/compose.prod.yaml')).toContain('    TRUST_PROXY: ${TRUST_PROXY:-1}');
    expect(read(cwd, 'demo/.env.production.example')).toContain('SITE_SERVICE_TOKEN=change-me');
    expect(read(cwd, 'demo/.env.production.example')).toContain('SITE_REVALIDATE_SECRET=change-me');
  });

  it('SEO-02 scaffolds locale-prefixed routes using the template locales', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git'], {
      deps: {
        templates: {
          blank: {
            name: 'blank',
            description: 'Localized',
            plugins: [],
            locales: { default: 'vi', supported: ['vi', 'en'] },
          },
        },
      },
    });
    expect(read(cwd, 'demo/apps/site/src/locales.ts')).toContain('["vi","en"]');
    expect(read(cwd, 'demo/apps/site/src/locales.ts')).toContain('defaultLocale = "vi"');
    expect(read(cwd, 'demo/apps/site/src/routes/index.tsx')).toContain('throw redirect(');
    expect(read(cwd, 'demo/apps/site/src/router.tsx')).toContain("trailingSlash: 'preserve'");
    const home = read(cwd, 'demo/apps/site/src/routes/$locale.index.tsx');
    expect(home).toContain('throw notFound()');
    expect(home).toContain("href: '/' + params.locale + '/' + location.searchStr, statusCode: 308");
    const seo = read(cwd, 'demo/apps/site/src/seo.ts');
    expect(seo).toContain('seoHead(');
    expect(seo).toContain('alternates(');
    const page = read(cwd, 'demo/apps/site/src/routes/$locale.$slug.tsx');
    expect(page).toContain('pageHead(');
    expect(page).toContain('encodeURIComponent(params.slug) + location.searchStr, statusCode: 308');
  });

  it('SITE-09 leaves the site and its runtime dependencies out of a default project', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    expect(readdirSync(join(cwd, 'demo/apps')).toSorted()).toEqual(['admin', 'server']);
    expect(read(cwd, 'demo/.env')).not.toContain('SITE_URL=');
    expect(read(cwd, 'demo/compose.prod.yaml')).not.toContain('  site:');
    expect(read(cwd, 'demo/deploy/Caddyfile')).not.toContain('site:3000');
  });

  it('SEO-05 scaffolds crawler policy from the validated site settings', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const route = read(cwd, 'demo/apps/site/src/routes/robots[.]txt.ts');
    expect(route).toContain("createFileRoute('/robots.txt')");
    expect(route).toContain("origin + '/sitemap.xml'");
    expect(route).toContain("'content-type': 'text/plain; charset=utf-8'");
    const start = read(cwd, 'demo/apps/site/src/start.ts');
    expect(start).toContain('publicSiteSettings().indexable');
    expect(start).toMatch(/await next\(\)[\s\S]*setResponseHeader\('x-robots-tag',/);
  });

  it('SEO-05 scaffolds an XML index and entity-type files backed by the generated client', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const site = 'demo/apps/site/src/';
    const sitemap = read(cwd, site + 'sitemap.server.ts');
    expect(sitemap).toContain('getSiteSitemap()');
    expect(sitemap).toContain('getSiteSitemapByType(');
    expect(sitemap).toContain('sitemapIndex(');
    expect(sitemap).toContain('sitemap(entries');
    expect(read(cwd, site + 'routes/sitemap[.]xml.ts')).toContain("createFileRoute('/sitemap.xml')");
    expect(read(cwd, site + 'routes/sitemap.$file.ts')).toContain("createFileRoute('/sitemap/$file')");
  });

  it('SEO-04 scaffolds validated structured data for published localized content', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const seo = read(cwd, 'demo/apps/site/src/seo.ts');
    expect(seo).toContain('page === undefined ? []');
    expect(seo).toContain("type: 'application/ld+json'");
    expect(seo).toContain('children: jsonLdText(');
    expect(seo).toContain('pageJsonLd(page, fields,');
    const fields = read(cwd, 'demo/apps/site/src/seo-fields.ts');
    expect(fields).toContain("'@type': 'WebPage'");
    expect(fields).toContain('inLanguage: locale');
  });

  it('SEO-03 accepts Unicode slugs and encodes them in canonical and alternate URLs', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const seo = read(cwd, 'demo/apps/site/src/seo.ts');
    expect(seo).toContain(String.raw`[\p{L}\p{N}._-]{1,120}$/u`);
    expect(seo).toContain('encodeURIComponent(slug)');
    expect(seo).toContain('encodeURIComponent(path)');
  });

  it('SITE-04 preserves TanStack Start CSRF protection when installing site middleware', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const start = read(cwd, 'demo/apps/site/src/start.ts');
    expect(start).toContain("createCsrfMiddleware({ filter: ({ handlerType }) => handlerType === 'serverFn' })");
    expect(start).toMatch(/requestMiddleware: \[[\w, ]*csrf\]/);
  });

  it('SITE-18 checks the final Start response and generates a session cache regression test', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const site = 'demo/apps/site/src/';
    const server = read(cwd, site + 'server.ts');
    expect(server).toMatch(/withSiteCache\(request, \(\) => fetch\(request, options\)\)/);
    const cache = read(cwd, site + 'site-cache.server.ts');
    expect(cache).toContain('readVisitorSessionCookie');
    expect(cache).toContain("response.headers.has('set-cookie')");
    const test = read(cwd, site + 'site-cache.test.ts');
    expect(test).toContain('readVisitorSessionCookie()');
    expect(test).toContain('expectSharedPage');
    expect(test).toContain("ssr.runner.import<typeof import('./server.ts')>('/src/server.ts')");
  });

  it('SITE-17 renders missing and failed pages inside the localized document shell', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const root = read(cwd, 'demo/apps/site/src/routes/__root.tsx');
    expect(root).toContain('shellComponent: Document');
    expect(root).toContain('notFoundComponent: MissingPage');
    expect(read(cwd, 'demo/apps/site/src/router.tsx')).toContain('defaultErrorComponent: FailedPage');
    expect(read(cwd, 'demo/apps/site/src/error-page.tsx')).toContain("href={'/' + locale + '/'}");
  });

  it('SITE-13 renders stock content routes without the Start client bundle', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const site = 'demo/apps/site/src/';
    expect(read(cwd, site + 'routes/$locale.index.tsx')).toContain('staticData: { documentOnly: true }');
    expect(read(cwd, site + 'routes/$locale.$slug.tsx')).toContain('staticData: { documentOnly: true }');
    expect(read(cwd, site + 'routes/__root.tsx')).toContain('{(consentEnabled || !documentOnly) && <Scripts />}');
    const server = read(cwd, site + 'server.ts');
    expect(server).toContain('return defaultStreamHandler(context)');
    expect(server).toContain('renderToReadableStream(createElement(StartServer, { router })');
    expect(server).toContain('preloads: []');
  });

  it('SITE-17 applies the admin site policy to errors and maintenance responses', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const site = 'demo/apps/site/src/';
    const start = read(cwd, site + 'start.ts');
    expect(start).toContain('loadSitePolicy(request, indexable)');
    expect(start).toContain('return renderMaintenance(request, pathname, policy)');
    const settings = read(cwd, site + 'site-policy-client.ts');
    expect(settings).toContain('client.getSettingsSitePolicy()');
    expect(read(cwd, site + 'error-page.tsx')).toContain('localizedSiteMessage(');
    const maintenance = read(cwd, site + 'maintenance.server.tsx');
    expect(maintenance).toContain('status: 503');
    expect(maintenance).toContain("'retry-after': String(policy.retryAfter)");
    expect(maintenance).toContain("headers.set('cache-control', 'private, no-store')");
    expect(read(cwd, site + 'server.ts')).toContain('return renderFailedDocument(request, responseHeaders)');
    expect(read(cwd, site + 'routes/__root.tsx')).toContain('reloadDocument: true');
    expect(read(cwd, site + 'site-policy.ts')).toContain('fetchSitePolicy(client)');
  });

  it('23.7 keeps populated dotenv files out of Git while allowing the examples', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--site', '--no-install', '--no-git']);
    const root = join(cwd, 'demo');
    execFileSync('git', ['init', '--quiet'], { cwd: root });
    expect(
      execFileSync(
        'git',
        ['check-ignore', '.env', '.env.production', 'apps/site/.env.local', '.env.example', '.env.production.example'],
        { cwd: root, encoding: 'utf8' },
      )
        .trim()
        .split('\n'),
    ).toEqual(['.env', '.env.production', 'apps/site/.env.local']);
  });

  it('UI-37 a project with an admin has apps/admin, which builds the admin from the plugins with Vite', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git', '--author', AUTHOR]);
    const admin = JSON.parse(read(cwd, 'demo/apps/admin/package.json'));
    expect(admin).toMatchObject({ name: 'demo-admin', private: true, type: 'module' });
    expect(admin.dependencies).toMatchObject({ '@bieberkit/admin-antd': '1.2.3', '@bieberkit/admin-core': '1.2.3' });
    expect(admin.devDependencies).toMatchObject({ bieberkit: '1.2.3' });
    // The admin gives each plugin its React, so every plugin of the server is a dependency of the admin too.
    const server = JSON.parse(read(cwd, 'demo/apps/server/package.json'));
    expect(server.dependencies).not.toHaveProperty('@bieberkit/admin-antd');
    for (const name of Object.keys(server.dependencies).filter((item) => item.includes('plugin-')))
      expect(admin.dependencies).toHaveProperty(name);
    expect(read(cwd, 'demo/apps/admin/vite.config.ts')).toContain(
      "import { bieberkitAdmin } from 'bieberkit/admin-vite';",
    );
    expect(read(cwd, 'demo/apps/admin/src/main.tsx')).toContain('startAdmin(root, { parts, contentBlocks: blocks });');
    expect(read(cwd, 'demo/apps/admin/src/admin.d.ts')).toContain("declare module 'virtual:bieberkit/admin'");
    expect(read(cwd, 'demo/apps/admin/index.html')).toContain('<script type="module" src="./src/main.tsx"></script>');
    expect(JSON.parse(read(cwd, 'demo/apps/admin/tsconfig.json')).compilerOptions.jsx).toBe('react-jsx');
    // The server's type check has no DOM and no JSX, so it leaves the admin to the tsconfig of the admin.
    expect(JSON.parse(read(cwd, 'demo/tsconfig.json')).exclude).toContain('apps/admin');
  });

  it('UI-37 --no-admin makes no apps/admin', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-admin', '--no-install', '--no-git']);
    expect(existsSync(join(cwd, 'demo/apps/admin'))).toBe(false);
    expect(JSON.parse(read(cwd, 'demo/apps/server/package.json')).dependencies).not.toHaveProperty(
      '@bieberkit/admin-antd',
    );
  });

  it('UI-37 pins React, Ant Design and Vite at the versions that the library of the admin is built with', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    const made = JSON.parse(read(cwd, 'demo/apps/admin/package.json'));
    const library = JSON.parse(
      readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'admin-antd', 'package.json'), 'utf8'),
    );
    const built = { ...library.dependencies, ...library.devDependencies };
    for (const name of [
      'react',
      'react-dom',
      'antd',
      '@tanstack/react-query',
      'vite',
      '@vitejs/plugin-react',
      '@types/react',
      '@types/react-dom',
    ])
      expect([name, { ...made.dependencies, ...made.devDependencies }[name]]).toEqual([name, built[name]]);
  });

  // pnpm gives an optional peer to a package only through the one that depends on it. What a plugin asks of the admin and `apps/admin`
  // does not declare is missing from the build of a new project, while this repository, which installs each plugin alone, builds.
  it('UI-38 apps/admin declares every package that the admin part of a first-party plugin asks its project for', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    const made = JSON.parse(read(cwd, 'demo/apps/admin/package.json'));
    const plugins = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'plugins');
    const manifests = readdirSync(plugins, { withFileTypes: true }).filter((entry) => entry.isDirectory());
    const asked = manifests.flatMap(({ name }) => {
      const manifest = JSON.parse(readFileSync(join(plugins, name, 'package.json'), 'utf8'));
      return Object.keys(manifest.peerDependencies ?? {});
    });
    expect(asked).toContain('@tanstack/react-query');
    // A driver of the server that a project installs when it wants it is no part of the screens (ADR 0043).
    const ofServer = new Set(['sharp']);
    expect([...new Set(asked)].filter((name) => !ofServer.has(name) && made.dependencies[name] === undefined)).toEqual(
      [],
    );
  });
});

const plugin = (name: string, requires: Record<string, string> = {}, keys: Record<string, string> = {}) => {
  const def = definePlugin({
    name,
    version: '1.0.0',
    core: '*',
    dialects: ['sqlite', 'postgres', 'mysql'],
    requires,
    env: Object.fromEntries(Object.keys(keys).map((key) => [key, env.string().describe(keys[key] ?? key)])),
  });
  return { name, version: '1.0.0', manifest: { ...toManifest(def), env: Object.keys(keys) } };
};

const index = (...entries: ReturnType<typeof plugin>[]): PluginIndex =>
  Object.fromEntries(entries.map((entry) => [entry.name, { version: entry.version, manifest: entry.manifest }]));

describe('section 6 steps 4 and 5: the plugin graph before anything is written', () => {
  const templates: Record<string, Template> = {
    blank: { name: 'blank', description: 'x', plugins: ['@bieberkit/plugin-seo', '@bieberkit/plugin-pages'] },
  };

  it('6 the plugins of the template and of --plugins are resolved into boot order, and written to the config and the server package', async () => {
    const cwd = workdir();
    const deps: CreateDeps = {
      templates,
      index: index(
        plugin('@bieberkit/plugin-pages', {}, { PAGES_ROOT: 'x' }),
        plugin('@bieberkit/plugin-seo', { '@bieberkit/plugin-pages': '*' }),
        plugin('@bieberkit/plugin-tags'),
      ),
    };
    const { code, data } = await create(
      cwd,
      ['demo', '--yes', '--plugins', '@bieberkit/plugin-tags', '--no-install', '--no-git', '--json'],
      { deps },
    );
    expect(code).toBe(0);
    expect(data.plugins).toEqual(['@bieberkit/plugin-pages', '@bieberkit/plugin-seo', '@bieberkit/plugin-tags']);
    const config = read(cwd, 'demo/bieberkit.config.ts');
    expect(config.indexOf('plugin-pages')).toBeLessThan(config.indexOf('plugin-seo'));
    expect(JSON.parse(read(cwd, 'demo/apps/server/package.json')).dependencies).toMatchObject({
      '@bieberkit/plugin-pages': '1.0.0',
      '@bieberkit/plugin-seo': '1.0.0',
    });
    expect(read(cwd, 'demo/.env')).toContain('PAGES_ROOT=');
    expect(read(cwd, 'demo/.env.example')).toContain('PAGES_ROOT=');
  });

  it('6 a graph that does not resolve stops with the code of the resolver, and the folder is not made', async () => {
    const cwd = workdir();
    const deps: CreateDeps = {
      templates,
      index: index(
        plugin('@bieberkit/plugin-seo', { '@bieberkit/plugin-pages': '*' }),
        plugin('@bieberkit/plugin-pages'),
      ),
    };
    const missing = await create(cwd, ['demo', '--yes', '--no-install', '--no-git', '--json'], {
      deps: { ...deps, templates: { blank: { name: 'blank', description: 'x', plugins: ['@bieberkit/plugin-seo'] } } },
    });
    expect([missing.code, missing.error.code]).toEqual([1, 'PLG_MISSING_REQUIRE']);
    const conflict = await create(cwd, ['demo', '--yes', '--no-install', '--no-git', '--json'], {
      deps: {
        templates,
        index: index(plugin('@bieberkit/plugin-seo'), {
          ...plugin('@bieberkit/plugin-pages'),
          manifest: { ...plugin('@bieberkit/plugin-pages').manifest, conflicts: ['@bieberkit/plugin-seo'] },
        }),
      },
    });
    expect(conflict.error.code).toBe('PLG_CONFLICT');
    expect(readdirSync(cwd)).toEqual([]);
  });

  it('6 a plugin that does not support the dialect is refused', async () => {
    const cwd = workdir();
    const only = plugin('@bieberkit/plugin-seo');
    const deps: CreateDeps = {
      templates: { blank: { name: 'blank', description: 'x', plugins: ['@bieberkit/plugin-seo'] } },
      index: index({ ...only, manifest: { ...only.manifest, dialects: ['postgres'] } }),
    };
    const { error } = await create(cwd, ['demo', '--yes', '--db', 'sqlite', '--no-install', '--no-git', '--json'], {
      deps,
    });
    expect(error.code).toBe('PLG_DIALECT');
    expect(readdirSync(cwd)).toEqual([]);
  });
});

const failingInstall: Exec = async (file) => {
  if (file === 'pnpm') throw new Error('network is down\nmore');
};
const failingGit: Exec = async (file) => {
  if (file === 'git') throw new Error('git is not installed');
};

const failingGenerate: Exec = async (_file, args) => {
  if (args.includes('generate')) throw new Error('the config cannot be read\nmore');
};

describe('section 6 steps 8 and 11: install and the first commit', () => {
  it('6 installs in the project, then makes the first commit signed by the author of the project, in this order', async () => {
    const cwd = workdir();
    const { calls, data } = await create(cwd, ['demo', '--yes', '--author', AUTHOR, '--json']);
    expect(calls.map((call) => `${call.file} ${call.args.join(' ')}`)).toEqual([
      'pnpm install',
      // The generated client is committed, so it is made before the first commit; without it bieberkit check fails (GEN-01).
      'pnpm exec bieberkit generate',
      'git init -b main',
      'git add -A',
      `git -c user.name=Ada Lovelace -c user.email=ada@example.com commit -q -m chore: initial commit from create-bieberkit`,
    ]);
    expect(calls.every((call) => call.cwd === join(cwd, 'demo'))).toBe(true);
    expect(data).toMatchObject({ installed: true, git: 'committed', problems: [] });
  });

  it('6 an install that fails leaves the project, says so, and exits with 1; the commit is still made', async () => {
    const cwd = workdir();
    const { code, data, err } = await create(cwd, ['demo', '--yes', '--json'], { deps: { exec: failingInstall } });
    expect(code).toBe(1);
    expect(data).toMatchObject({ installed: false, git: 'committed' });
    expect(data.problems[0]).toContain('pnpm install failed: network is down');
    expect(existsSync(join(cwd, 'demo/bieberkit.config.ts'))).toBe(true);
    // The progress goes to stderr, and a problem of install is data on stdout and not an error document.
    expect(err).not.toContain('error[');
  });

  it('GEN-01 a generate that fails is a problem that says how to run it, and nothing is generated without an install', async () => {
    const cwd = workdir();
    const { code, data } = await create(cwd, ['demo', '--yes', '--json'], { deps: { exec: failingGenerate } });
    expect(code).toBe(1);
    expect(data).toMatchObject({ installed: true, git: 'committed' });
    expect(data.problems[0]).toContain('bieberkit generate failed: the config cannot be read');
    const skipped = await create(workdir(), ['demo', '--yes', '--no-install', '--no-git', '--json']);
    expect(skipped.calls).toEqual([]);
  });

  it('GEN-01 the next steps generate the client whenever create did not, so that bieberkit check passes', async () => {
    const skipped = await create(workdir(), ['demo', '--yes', '--no-install', '--no-git', '--json']);
    expect(skipped.data.next).toContain('pnpm exec bieberkit generate');
    const failed = await create(workdir(), ['demo', '--yes', '--no-git', '--json'], {
      deps: { exec: failingGenerate },
    });
    expect(failed.data.next).toEqual(['cd demo', 'pnpm exec bieberkit generate', 'pnpm dev']);
    const done = await create(workdir(), ['demo', '--yes', '--no-git', '--json']);
    expect(done.data.next).toEqual(['cd demo', 'pnpm dev']);
  });

  it('6 a git that fails is a problem, and does not remove the files', async () => {
    const cwd = workdir();
    const { code, data } = await create(cwd, ['demo', '--yes', '--no-install', '--json'], {
      deps: { exec: failingGit },
    });
    expect([code, data.git]).toEqual([1, 'failed']);
    expect(existsSync(join(cwd, 'demo/package.json'))).toBe(true);
  });

  it('6 a real repository gets one commit with every file but .env, signed by the author', async () => {
    const cwd = workdir();
    const real = createCommand({ gitUser: () => GIT, random: counter() });
    const run = createRunner({ name: 'create-bieberkit', version: '0.0.0', commands: [real], single: 'create' });
    const code = await run(['demo', '--yes', '--no-install', '--author', AUTHOR], {
      stdout: () => undefined,
      stderr: () => undefined,
      cwd,
    });
    expect(code).toBe(0);
    const git = (...args: string[]): string =>
      execFileSync('git', args, { cwd: join(cwd, 'demo'), encoding: 'utf8' }).trim();
    expect(git('log', '--format=%an <%ae>|%s')).toBe(`${AUTHOR}|chore: initial commit from create-bieberkit`);
    const tracked = git('ls-files').split('\n');
    expect(tracked).toContain('bieberkit.config.ts');
    expect(tracked).toContain('.env.example');
    expect(tracked).not.toContain('.env');
    expect(git('status', '--porcelain')).toBe('');
  });
});

describe('UI-22 what git leaves out of a new project', () => {
  it('UI-22 leaves out the database, the files and the copies of the built admin', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git']);
    const ignored = read(cwd, 'demo/.gitignore').split('\n');
    for (const entry of ['data/*.db', 'data/admin-assets', 'storage']) expect(ignored).toContain(entry);
  });
});

describe('UI-38 the project that create writes', () => {
  const repository = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

  it('UI-38 passes the type check that bieberkit build runs, with the compiler options of its own tsconfig', async () => {
    const cwd = workdir();
    await create(cwd, ['demo', '--yes', '--no-install', '--no-git', '--author', AUTHOR]);
    const root = join(cwd, 'demo');
    // What pnpm install leaves for the config: core, here from its source, and the types of Node.js.
    mkdirSync(join(root, 'node_modules', '@bieberkit'), { recursive: true });
    symlinkSync(join(repository, 'packages', 'core'), join(root, 'node_modules', '@bieberkit', 'core'), 'dir');
    writeFileSync(
      join(root, 'tsconfig.check.json'),
      JSON.stringify({
        extends: './tsconfig.json',
        compilerOptions: {
          customConditions: ['@bieberkit/source'],
          typeRoots: [join(repository, 'node_modules', '@types')],
        },
        // The entry point of the processes needs every package of the server, which is not what this checks.
        include: ['bieberkit.config.ts'],
      }),
    );
    let output = '';
    try {
      execFileSync(join(repository, 'node_modules', '.bin', 'tsc'), ['--noEmit', '-p', 'tsconfig.check.json'], {
        cwd: root,
        encoding: 'utf8',
        stdio: 'pipe',
      });
    } catch (error) {
      output = String(Reflect.get(Object(error), 'stdout'));
    }
    expect(output).toBe('');
  }, 60_000);
});
