/**
 * BieberKit
 *
 * @file        packages/create/src/scaffold/render.ts
 * @description The files of a new project: the config, the env files with fresh secrets, the compose file, the workspace and the app, each with the header of section 23.7.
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

import { readSkills } from './skills.ts';
import { adminFiles } from './admin.ts';
import { siteFiles } from './site.ts';
import { siteFormFiles } from './site-forms.ts';
import { coreEnv, describeEnv } from '@bieberkit/core';
import type { Dialect, EnvDescription } from '@bieberkit/core';
import type { Choices } from './choices.ts';
import {
  renderBackupScript,
  renderCaddyfile,
  renderComposeProduction,
  renderDockerfile,
  renderDockerignore,
  renderImageScript,
  renderProductionEnv,
  renderSiteDockerfile,
  renderSqliteBackupScript,
  renderUploadScript,
} from './deploy.ts';
import { renderEnvExample } from './env-example.ts';
import { LICENSES } from './licenses.ts';

export interface ProjectFile {
  /** Relative to the project folder, with `/`. */
  readonly path: string;
  readonly content: string;
}

/** What the plan decided and the render needs. */
export interface Plan {
  /** The plugins in boot order, with the version that the index has. */
  readonly plugins: readonly {
    readonly name: string;
    readonly version: string;
    readonly env: readonly string[];
    readonly envRows?: readonly EnvDescription[];
  }[];
  readonly year: number;
  /** The version of the framework packages: they share one (section 24.2). */
  readonly framework: string;
  /** Where secrets come from. A test gives a fixed one. */
  readonly random: () => string;
}

const PNPM = '12.21.0';

type Style = 'block' | 'hash' | 'html';

/** The header of section 23.7 for a file of this style: the project, the path, what the file is, the author and the license. */
function header(style: Style, choices: Choices, plan: Plan, path: string, description: string): string {
  const holder = choices.author.replace(/\s*<[^>]*>\s*$/, '');
  const lines = [
    choices.project.name,
    '',
    `@file        ${path}`,
    `@description ${description}`,
    `@author      ${choices.author}`,
    `@copyright   Copyright (c) ${plan.year} ${holder}`,
    `@license     ${choices.license}`,
  ];
  if (style === 'block') return `/**\n${lines.map((line) => (line === '' ? ' *' : ` * ${line}`)).join('\n')}\n */\n\n`;
  if (style === 'hash') return `${lines.map((line) => (line === '' ? '#' : `# ${line}`)).join('\n')}\n\n`;
  return `<!--\n${lines.map((line) => (line === '' ? '' : `  ${line}`)).join('\n')}\n-->\n\n`;
}

const json = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;
const identifier = (folder: string): string => folder.replaceAll(/[^a-z0-9_]/g, '_');

export function databaseUrl(dialect: Dialect, folder: string): string {
  const name = identifier(folder);
  if (dialect === 'sqlite') return './data/app.db';
  return dialect === 'postgres'
    ? `postgres://${name}:${name}@localhost:5432/${name}`
    : `mysql://${name}:${name}@localhost:3306/${name}`;
}

/** The text of `.env`: development defaults and fresh secrets (section 6, step 7). It is not committed. */
export function renderDotenv(choices: Choices, plan: Plan): string {
  const name = identifier(choices.project.folder);
  const values: [string, string][] = [
    ['APP_NAME', choices.project.folder],
    ['APP_ENV', 'development'],
    ['APP_URL', 'http://localhost:3000'],
    ['APP_KEY', plan.random()],
    ['AUTH_SECRET', plan.random()],
    ['DB_CONNECTION', choices.dialect],
    ['DATABASE_URL', databaseUrl(choices.dialect, choices.project.folder)],
    ['REDIS_URL', 'redis://localhost:6379'],
    ['CACHE_REDIS_URL', 'redis://localhost:6380'],
    ['QUEUE_DRIVER', 'sync'],
    ['CACHE_DRIVER', 'file'],
    ['STORAGE_DISK', 'local'],
    ['MAIL_DRIVER', 'log'],
  ];
  if (choices.site)
    values.push(
      ['SITE_URL', 'http://localhost:3001'],
      ['SITE_API_URL', 'http://localhost:3000'],
      ['SITE_SERVICE_TOKEN', plan.random()],
      ['SITE_REVALIDATE_SECRET', plan.random()],
    );
  // A key that holds a password, a secret, a token or a key gets a random value, so that the project works after `create` and no plugin
  // ships a default password. The person reads it in this file, which is not committed.
  const secretLike = /_(?:PASSWORD|SECRET|TOKEN|KEY)$/;
  const plugins = plan.plugins.flatMap((plugin) =>
    plugin.env.map((key) => {
      const given = plugin.envRows?.find((row) => row.key === key)?.default;
      return `${key}=${secretLike.test(key) ? plan.random() : (given ?? '')}`;
    }),
  );
  void name;
  return [
    '# Development settings and the secrets made when the project was created. This file is not committed.',
    ...values.map(([key, value]) => `${key}=${value}`),
    ...(plugins.length === 0 ? [] : ['', '# Keys of the plugins that need a value.', ...plugins]),
    '',
  ].join('\n');
}

function renderConfig(choices: Choices, plan: Plan): string {
  const template = choices.template;
  const locales = template.locales ?? { default: 'en', supported: ['en'] };
  const plugins = plan.plugins.map((plugin) => `    '${plugin.name}',`).join('\n');
  return `${header('block', choices, plan, 'bieberkit.config.ts', 'The configuration of the project: its plugins, its database and its languages.')}import { defineConfig } from '@bieberkit/core';
import type { ProjectConfigInput } from '@bieberkit/core';

// The type is written: the project has isolatedDeclarations, which does not infer the type of an export.
const config: ProjectConfigInput = defineConfig({
  name: '${choices.project.name}',
  author: '${choices.author}',
  license: '${choices.license}',
  database: { dialect: '${choices.dialect}' },
  tenancy: { mode: '${template.tenancy ?? 'single'}' },
  locales: { default: '${locales.default}', supported: [${locales.supported.map((tag) => `'${tag}'`).join(', ')}] },
${template.adminMenu === undefined ? '' : `  admin: { menu: ${JSON.stringify(template.adminMenu)} },\n`}  plugins: [${plugins === '' ? '' : `\n${plugins}\n  `}],
});

export default config;
`;
}

function renderCompose(choices: Choices, plan: Plan): string {
  const name = identifier(choices.project.folder);
  const database =
    choices.dialect === 'postgres'
      ? `  db:
    image: postgres:15
    environment:
      POSTGRES_USER: ${name}
      POSTGRES_PASSWORD: ${name}
      POSTGRES_DB: ${name}
    ports:
      - '5432:5432'
    volumes:
      - db-data:/var/lib/postgresql/data
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U ${name}']
      interval: 5s
      retries: 10
`
      : choices.dialect === 'mysql'
        ? `  db:
    image: mysql:8.4
    environment:
      MYSQL_USER: ${name}
      MYSQL_PASSWORD: ${name}
      MYSQL_DATABASE: ${name}
      MYSQL_ROOT_PASSWORD: ${name}
    ports:
      - '3306:3306'
    volumes:
      - db-data:/var/lib/mysql
    healthcheck:
      test: ['CMD', 'mysqladmin', 'ping', '-h', 'localhost']
      interval: 5s
      retries: 10
`
        : '';
  return `${header('hash', choices, plan, 'compose.yaml', 'The services that bieberkit dev starts: the database and Valkey for development.')}services:
${database}  valkey:
    image: valkey/valkey:8
    command: ['valkey-server', '--maxmemory-policy', 'noeviction']
    ports:
      - '6379:6379'
  valkey-cache:
    image: valkey/valkey:8
    command: ['valkey-server', '--maxmemory', '128mb', '--maxmemory-policy', 'allkeys-lru']
    ports:
      - '6380:6379'
${choices.dialect === 'sqlite' ? '' : '\nvolumes:\n  db-data:\n'}`;
}

function renderWorkspace(choices: Choices, plan: Plan): string {
  const builds = choices.dialect === 'sqlite' ? '  better-sqlite3: true\n' : '';
  return `${header('hash', choices, plan, 'pnpm-workspace.yaml', 'The workspace and the supply chain settings of the project (SEC-11).')}packages:
  - 'apps/*'
  - 'packages/*'
  - 'plugins/*'

# A plugin that the server and the admin both use is installed for each with what it asks for: joined, the server would carry the
# React and the Ant Design of the screens into its image.
dedupePeerDependents: false

# New versions become installable 7 days after publication. Do not relax these to make an install pass: report the failure.
minimumReleaseAge: 10080
trustPolicy: no-downgrade
blockExoticSubdeps: true
strictDepBuilds: true
allowBuilds:
${builds}  msgpackr-extract: false
saveExact: true
`;
}

function renderMain(choices: Choices, plan: Plan): string {
  return `${header('block', choices, plan, 'apps/server/src/main.ts', 'The entry point of every process: it reads the role from the arguments (web, worker, scheduler, migrate or dev) and starts it.')}import { main } from '@bieberkit/server';

process.exitCode = await main();
`;
}

function renderAgents(choices: Choices, plan: Plan): string {
  return `${header('html', choices, plan, 'AGENTS.md', 'Instructions for the people and the agents that work on this project.')}# ${choices.project.name}

Built on BieberKit. The commands run from the root of the project:

- \`pnpm dev\` starts the services of \`compose.yaml\` and the server in watch mode.
- \`pnpm check\` runs the rules of the framework (\`bieberkit check\`): headers, env access, boundaries, SQL, transactions, migrations.
- \`bieberkit routes\`, \`bieberkit openapi\` and \`bieberkit client:generate\` show and generate the API.
- \`bieberkit make:module\`, \`make:entity\` and \`make:job\` start new code from the official recipes.
- \`bieberkit make:plugin bieberkit-plugin-<name>\` makes a plugin in \`plugins/\`, with its backend and its page in the admin.

Where code goes. Every module (\`apps/server/src/modules/<name>/\`) and every plugin (\`plugins/<name>/src/\`) has the same shape, and \`bieberkit check layout\` says when a file is out of place:

- \`module.ts\` (a module) or \`index.ts\` (a plugin) declares and publishes. It holds no logic.
- \`entities/\` one file for each entity. \`services/\` business logic and transactions. \`routes/\` custom routes. \`actions/\` actions of an entity.
- \`jobs/\` background work. \`events/\` event names, payloads and subscriptions. \`workflows/\` many steps. \`settings/\` declared settings.
- Routes, actions, jobs and subscriptions call services. A service never calls them.
- A plugin keeps its screens in \`admin/\`: \`index.ts\` declares the slots, \`admin/pages/\` whole screens, \`admin/tabs/\` tabs,
  \`admin/fields/\` controls of fields, \`admin/components/\` smaller pieces, \`admin/lib/\` what has no user interface, \`admin/messages/\` the texts.
- Screens of the project itself go in \`apps/admin/src\`.
- A folder is made when it has a file. A test lies next to what it tests.

Rules:

- Every file starts with the header of its project: \`bieberkit check headers\`.
- Read the environment only through the validated config of \`@bieberkit/core\`, never the global environment object.
- Files marked \`@generated\` are never edited by hand: change their source and run \`bieberkit generate\`.
- Plugins are dependencies, never copied into the project.

Docs. Each package carries its docs, at the version that is installed, in \`node_modules/@bieberkit/<package>/docs/\`, and \`node_modules/@bieberkit/core/docs/llms.txt\` lists them. The skills of the framework are in \`.agents/skills/\` (and \`.claude/skills/\` for Claude Code): start with \`bieberkit-start-here\`.

## Fix small problems without being asked

A small problem that you meet while working is yours to fix: a bug, a warning of the linter, the console or the browser, a deprecated API, a failing or flaky check (also one that your change did not cause), a setting that has no effect, a misleading message, a wrong or stale line of the documentation. Do not leave it as a note, and do not ask first.

- It is small when the fix is clear and needs none of these: a change to authentication, authorization or what a tenant can reach, a file that deploys the project or runs its CI, a new dependency, a breaking change of an API or of stored data, or a choice between designs. A problem that needs one of these is not small: report it with the fix that you recommend and why.
- Reproduce it first, with a test or a run. If you cannot, say what you saw and what you could not show.
- Fix it with a test, in a commit of its own. In the report, list it apart from the task that was asked.
- A problem inside a BieberKit package is not fixed in \`node_modules\`: report it, with the steps that show it.
- This changes nothing about merging, pushing, releasing, deploying or the other actions that are hard to take back.
`;
}

/** Every file of the new project, in the order of their paths. Nothing has been written yet (section 6: a failed check leaves the folder alone). */
export function renderProject(choices: Choices, plan: Plan): ProjectFile[] {
  const folder = choices.project.folder;
  const pins = (names: readonly string[]): Record<string, string> =>
    Object.fromEntries(names.map((name) => [name, plan.framework]));
  const pluginPins = Object.fromEntries(plan.plugins.map((plugin) => [plugin.name, plugin.version]));
  const rows = describeEnv(coreEnv);
  const example = renderEnvExample([
    ...rows,
    ...plan.plugins.flatMap(
      (plugin) =>
        plugin.envRows ??
        plugin.env.map((key) => ({
          key,
          type: 'string' as const,
          required: true,
          secret: false,
          description: `Setting of ${plugin.name}`,
        })),
    ),
  ]);
  const files: ProjectFile[] = [
    {
      path: 'package.json',
      content: json({
        name: choices.project.name,
        version: '0.0.0',
        private: true,
        type: 'module',
        license: choices.license,
        author: choices.author,
        packageManager: `pnpm@${PNPM}`,
        scripts: {
          dev: 'bieberkit dev',
          build: 'bieberkit build',
          start: 'bieberkit start',
          check: 'bieberkit check',
          test: 'bieberkit test',
        },
        // bieberkit.config.ts sits at the root and imports core, and the migrations there import data, so the root declares both:
        // pnpm resolves nothing that a package does not declare.
        devDependencies: {
          ...pins(['bieberkit', '@bieberkit/core', '@bieberkit/data', '@bieberkit/testing']),
          '@types/node': '24.19.2',
          typescript: '7.0.2',
          vitest: '4.1.12',
        },
        engines: { node: '>=24.12' },
      }),
    },
    { path: 'pnpm-workspace.yaml', content: renderWorkspace(choices, plan) },
    {
      path: 'apps/server/package.json',
      content: json({
        name: `${folder}-server`,
        version: '0.0.0',
        private: true,
        type: 'module',
        dependencies: {
          ...pins(['@bieberkit/core', '@bieberkit/data', '@bieberkit/http', '@bieberkit/queue', '@bieberkit/server']),
          ...(choices.site ? pins(['@bieberkit/auth']) : {}),
          ...pluginPins,
          // Reads the XLSX files of an import. An optional peer of `@bieberkit/transfer`: without it, CSV alone (ADR 0045).
          'read-excel-file': '9.3.20',
          zod: '4.6.7',
        },
      }),
    },
    { path: 'apps/server/src/main.ts', content: renderMain(choices, plan) },
    {
      path: 'tsconfig.json',
      content: json({
        compilerOptions: {
          target: 'esnext',
          module: 'esnext',
          moduleResolution: 'bundler',
          lib: ['esnext'],
          types: ['node'],
          strict: true,
          noUncheckedIndexedAccess: true,
          exactOptionalPropertyTypes: true,
          verbatimModuleSyntax: true,
          allowImportingTsExtensions: true,
          erasableSyntaxOnly: true,
          isolatedDeclarations: true,
          declaration: true,
          noEmit: true,
          skipLibCheck: true,
        },
        include: [
          'bieberkit.config.ts',
          'apps/**/*.ts',
          'packages/**/*.ts',
          'plugins/*/src/**/*.ts',
          '.bieberkit/types/*.d.ts',
        ],
        // The admin and the screens of a plugin have a tsconfig of their own: they need the DOM and JSX, which the server must not see.
        exclude: [
          ...(choices.admin ? ['apps/admin'] : []),
          ...(choices.site ? ['apps/site'] : []),
          'plugins/*/src/admin',
        ],
      }),
    },
    { path: 'bieberkit.config.ts', content: renderConfig(choices, plan) },
    { path: '.env', content: renderDotenv(choices, plan) },
    { path: '.env.example', content: example },
    { path: 'compose.yaml', content: renderCompose(choices, plan) },
    { path: 'AGENTS.md', content: renderAgents(choices, plan) },
    // Claude Code reads `.claude/skills/` and the other agents read `.agents/skills/`: one text, written under both (ADR 0070).
    ...readSkills().flatMap((skill) =>
      ['.agents/skills', '.claude/skills'].flatMap((root) =>
        skill.files.map((file) => {
          const path = `${root}/${skill.name}/${file.path}`;
          return {
            path,
            content: `${file.frontMatter === '' ? '' : `${file.frontMatter}\n`}${header('html', choices, plan, path, file.description)}${file.body}`,
          };
        }),
      ),
    ),
    {
      path: 'CLAUDE.md',
      content: `${header('html', choices, plan, 'CLAUDE.md', 'Points Claude Code at AGENTS.md.')}@AGENTS.md\n`,
    },
    {
      path: '.gitignore',
      content: `${header('hash', choices, plan, '.gitignore', 'What git leaves out: installed packages, builds, the environment, and what is generated and not committed.')}node_modules\ndist\ncoverage\n.env\n.env.*\n!.env.example\n!.env.production.example\n.bieberkit\nstorage\ndata/*.db\ndata/admin-assets\n.turbo\n${choices.site ? '.output\n.tanstack\napps/site/src/routeTree.gen.ts\n' : ''}`,
    },
  ];
  if (choices.template.seed !== undefined) {
    const path = 'apps/server/src/seed.ts';
    files.push({
      path,
      content: header('block', choices, plan, path, 'Seeds the starter data of the project.') + choices.template.seed,
    });
  }
  if (choices.admin) {
    files.push(
      ...adminFiles({
        folder,
        pins,
        plugins: pluginPins,
        header: (style, path, description) => header(style, choices, plan, path, description),
      }),
    );
  }
  if (choices.site) {
    const siteHeader: Parameters<typeof siteFormFiles>[0] = (style, path, description) =>
      header(style, choices, plan, path, description);
    files.push(
      ...siteFiles({
        folder,
        pins,
        locales: choices.template.locales ?? { default: 'en', supported: ['en'] },
        ...(choices.template.siteTheme === undefined ? {} : { theme: choices.template.siteTheme }),
        header: siteHeader,
      }),
      ...siteFormFiles(siteHeader),
    );
  }
  const head = (path: string, description: string): string => header('hash', choices, plan, path, description);
  // A JavaScript file cannot begin with a `#` comment.
  const blockHead = (path: string, description: string): string => header('block', choices, plan, path, description);
  files.push(
    { path: 'Dockerfile', content: renderDockerfile(folder, head, { admin: choices.admin }) },
    { path: '.dockerignore', content: renderDockerignore(head, choices) },
    { path: 'compose.prod.yaml', content: renderComposeProduction(choices.dialect, folder, head, choices) },
    { path: '.env.production.example', content: renderProductionEnv(choices.dialect, folder, head, choices) },
    { path: 'deploy/Caddyfile', content: renderCaddyfile(head, choices) },
    { path: 'deploy/upload.sh', content: renderUploadScript(head) },
    { path: 'deploy/image.mjs', content: renderImageScript(blockHead) },
    choices.dialect === 'sqlite'
      ? { path: 'deploy/backup.mjs', content: renderSqliteBackupScript(blockHead) }
      : { path: 'deploy/backup.sh', content: renderBackupScript(choices.dialect, head) },
  );
  if (choices.site) files.push({ path: 'apps/site/Dockerfile', content: renderSiteDockerfile(head) });
  if (choices.dialect === 'sqlite') files.push({ path: 'data/.gitkeep', content: '' });
  const text = LICENSES[choices.license];
  if (text !== undefined) {
    files.push({ path: 'LICENSE', content: text.render(plan.year, choices.author.replace(/\s*<[^>]*>\s*$/, '')) });
  }
  return files.toSorted((a, b) => (a.path < b.path ? -1 : 1));
}
