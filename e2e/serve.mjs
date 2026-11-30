/**
 * BieberKit
 *
 * @file        e2e/serve.mjs
 * @description Starts the project that the browser test signs in to: it makes a blank project, links the packages of this repository, migrates, seeds the administrator, and runs the web role in the foreground (spec section 21).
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

import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

// Two servers run in one test: the admin at /admin of the application, and the admin at the root of a host of its own.
const PORT = Number(process.env.E2E_PORT ?? 4310);
const ADMIN_EMAIL = 'admin@example.com';
const ADMIN_PASSWORD = 'Playwright-Admin-Passw0rd!';

const REPOSITORY = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(REPOSITORY, 'packages', 'cli', 'dist', 'bin.js');
const PLUGINS = ['users', 'roles', 'settings', 'audit-log', 'notifications', 'media'];
const PACKAGES = [
  'core',
  'data',
  'http',
  'queue',
  'server',
  'auth',
  'log',
  'cache',
  'mail',
  'storage',
  'admin-core',
  'admin-antd',
  'content',
  'transfer',
];
// What the admin of the project is built with, linked from where the library of the admin has it, so that there is one copy.
const ADMIN_TOOLS = ['vite', '@vitejs/plugin-react', 'react', 'react-dom', 'antd'];

// The tests of the account read the mailed links from the outbox, so the database is where they can find it.
const DATABASE = join(tmpdir(), `bk-e2e-${PORT}.db`);
for (const suffix of ['', '-wal', '-shm']) rmSync(`${DATABASE}${suffix}`, { force: true });

const env = {
  ...process.env,
  APP_ENV: 'development',
  DATABASE_URL: DATABASE,
  MAIL_FROM: 'BieberKit e2e <e2e@example.com>',
  // Each test of the account signs in from an address of its own, so that the limit of sign ins for an address is not shared.
  TRUST_PROXY: 'true',
  APP_URL: `http://127.0.0.1:${PORT}`,
  ...(process.env.E2E_ADMIN_URL === undefined ? {} : { ADMIN_URL: process.env.E2E_ADMIN_URL }),
  APP_PORT: String(PORT),
  METRICS_PORT: String(PORT + 1),
  LOG_LEVEL: 'warn',
  USERS_ADMIN_EMAIL: ADMIN_EMAIL,
  USERS_ADMIN_PASSWORD: ADMIN_PASSWORD,
};

function run(cwd, args) {
  const result = spawnSync(process.execPath, [CLI, ...args], { cwd, env, encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(`bieberkit ${args.join(' ')} failed:\n${result.stdout}${result.stderr}\n`);
    process.exit(1);
  }
}

if (!existsSync(CLI) || !existsSync(join(REPOSITORY, 'packages', 'admin-antd', 'dist', 'index.js'))) {
  process.stderr.write('Run `pnpm build` first: the browser test uses the built packages and the built admin.\n');
  process.exit(1);
}

const parent = mkdtempSync(join(tmpdir(), 'bk-e2e-'));
const root = join(parent, 'demo');
run(parent, ['create', 'demo', '--yes', '--no-install', '--no-git', '--author', 'Test <test@example.com>']);
// What `pnpm install` leaves in a project, from the packages of this repository.
mkdirSync(join(root, 'node_modules', '@bieberkit'), { recursive: true });
for (const name of PACKAGES)
  symlinkSync(join(REPOSITORY, 'packages', name), join(root, 'node_modules', '@bieberkit', name), 'dir');
for (const name of PLUGINS)
  symlinkSync(join(REPOSITORY, 'plugins', name), join(root, 'node_modules', '@bieberkit', `plugin-${name}`), 'dir');
symlinkSync(join(REPOSITORY, 'packages', 'data', 'node_modules', 'zod'), join(root, 'node_modules', 'zod'), 'dir');
symlinkSync(join(REPOSITORY, 'packages', 'cli'), join(root, 'node_modules', 'bieberkit'), 'dir');
mkdirSync(join(root, 'node_modules', '@vitejs'), { recursive: true });
for (const name of ADMIN_TOOLS)
  symlinkSync(
    join(REPOSITORY, 'packages', 'admin-antd', 'node_modules', name),
    join(root, 'node_modules', name),
    'dir',
  );
// The admin depends on every plugin of the project, as `create` and `bieberkit add` write it.
mkdirSync(join(root, 'apps', 'admin', 'node_modules', '@bieberkit'), { recursive: true });
for (const name of PLUGINS)
  symlinkSync(
    join(REPOSITORY, 'plugins', name),
    join(root, 'apps', 'admin', 'node_modules', '@bieberkit', `plugin-${name}`),
    'dir',
  );
mkdirSync(join(root, 'data'), { recursive: true });
writeFileSync(join(root, 'apps', 'server', 'src', 'seed.ts'), 'export default async function seed() {}\n');

// A plugin with accounts and tickets, because the base plugins have no entity that the screens can create and change.
// It lies in `plugins/` of the project and is linked, as a plugin that the person writes: its admin part is TypeScript that the build
// of the project compiles.
const crm = join(root, 'plugins', 'crm');
// Without its tsconfig, which points at the sources of this repository.
cpSync(join(REPOSITORY, 'e2e', 'fixtures', 'crm'), crm, {
  recursive: true,
  filter: (source) => !source.endsWith('tsconfig.json'),
});
symlinkSync(crm, join(root, 'node_modules', '@bieberkit', 'plugin-crm'), 'dir');
const configPath = join(root, 'bieberkit.config.ts');
// The server of the host of its own has a brand of its own, so that the test sees it travel from the config to the page (UI-33).
const brand =
  process.env.E2E_ADMIN_URL === undefined
    ? ''
    : "admin: { brand: { name: 'Acme Works', tagline: 'Acme at work.' } },\n  ";
writeFileSync(
  configPath,
  readFileSync(configPath, 'utf8').replace('plugins: [', `${brand}plugins: [\n    '@bieberkit/plugin-crm',`),
);

symlinkSync(crm, join(root, 'apps', 'admin', 'node_modules', '@bieberkit', 'plugin-crm'), 'dir');

/** A program that has to succeed before the server starts. */
function node(cwd, args) {
  const result = spawnSync(process.execPath, args, { cwd, env, encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(`node ${args.join(' ')} failed:\n${result.stdout}${result.stderr}\n`);
    process.exit(1);
  }
}

// The admin of the project, built from its plugins as `bieberkit build` builds it, and held to the budget of section 18.1.
const admin = join(root, 'apps', 'admin');
node(admin, [join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build']);
node(REPOSITORY, [join(REPOSITORY, 'tools', 'check-admin-size.ts'), join(admin, 'dist')]);

run(root, ['migrate:make']);
run(root, ['migrate']);
// The worker sends what waits in the outbox and removes it. The tests read the mailed links, so the database of the tests alone
// keeps a copy of each record as it is written.
const kept = new DatabaseSync(DATABASE);
kept.exec(`
  create table e2e_outbox as select * from bk_outbox where 0;
  create trigger e2e_keep_outbox after insert on bk_outbox
  begin insert into e2e_outbox select * from bk_outbox where id = new.id; end;
`);
kept.close();
run(root, ['db:seed']);

const main = join(root, 'apps', 'server', 'src', 'main.ts');
const server = spawn(process.execPath, [main, 'web'], { cwd: root, env, stdio: 'inherit' });
// A worker beside the web process, as a deployment has one: it makes the files of the exports. It serves nothing but its metrics.
const worker = spawn(process.execPath, [main, 'worker'], {
  cwd: root,
  env: { ...env, METRICS_PORT: String(PORT + 5) },
  stdio: 'inherit',
});
const stop = () => {
  server.kill('SIGTERM');
  worker.kill('SIGTERM');
  rmSync(parent, { recursive: true, force: true });
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
server.on('exit', (code) => {
  worker.kill('SIGTERM');
  process.exit(code ?? 1);
});
worker.on('exit', (code) => {
  // Without it the tests of the exports would wait for a file that nobody makes.
  if (code !== 0 && code !== null) {
    process.stderr.write(`The worker ended with ${String(code)}.\n`);
    server.kill('SIGTERM');
  }
});
