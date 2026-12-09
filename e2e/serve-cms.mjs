/**
 * BieberKit
 *
 * @file        e2e/serve-cms.mjs
 * @description Serves a generated CMS admin and public site for the CMS UX browser regression tests.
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

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const repository = resolve(import.meta.dirname, '..');
const cli = join(repository, 'packages/cli/dist/bin.js');
const vite = join(repository, 'node_modules/vite/bin/vite.js');
const temp = mkdtempSync(join(tmpdir(), 'bk-cms-ux-'));
const root = join(temp, 'cms');
const api = 'http://127.0.0.1:4410';
const site = 'http://127.0.0.1:4411';
const children = [];
const env = {
  ...process.env,
  APP_ENV: 'development',
  APP_URL: api,
  APP_PORT: '4410',
  METRICS_PORT: '4412',
  DATABASE_URL: join(temp, 'cms.sqlite'),
  CACHE_DRIVER: 'memory',
  TRUST_PROXY: 'true',
  LOG_LEVEL: 'error',
  SITE_URL: site,
  SITE_SERVICE_TOKEN: randomBytes(32).toString('base64url'),
  SITE_REVALIDATE_SECRET: randomBytes(32).toString('base64url'),
  USERS_ADMIN_EMAIL: 'cms-ux@example.test',
  USERS_ADMIN_PASSWORD: 'CMS-UX-Passw0rd!',
};

function link(target, destination) {
  mkdirSync(dirname(destination), { recursive: true });
  symlinkSync(target, destination, 'dir');
}

function launch(args, cwd, childEnv = env) {
  const child = spawn(process.execPath, args, { cwd, env: childEnv, stdio: 'inherit' });
  const exited = once(child, 'exit');
  children.push({ child, exited });
  return { child, exited };
}

async function run(args, cwd) {
  const { exited } = launch(args, cwd);
  const [code, signal] = await exited;
  assert.equal(code, 0, args[0] + ' failed' + (signal === null ? '' : ' with ' + signal));
}

async function ready(url, child) {
  for (let attempt = 0; attempt < 200; attempt++) {
    assert.equal(child.exitCode, null, 'Server stopped while waiting for ' + url);
    const reply = await fetch(url, { signal: AbortSignal.timeout(2000) }).catch(() => undefined);
    const ok = reply?.ok;
    await reply?.body?.cancel();
    if (ok) return;
    await delay(100);
  }
  throw new Error('CMS fixture did not serve ' + url);
}

let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  for (const { child } of children) if (child.exitCode === null) child.kill('SIGTERM');
  await Promise.all(children.map(({ exited }) => exited));
  rmSync(temp, { recursive: true, force: true });
}
process.on('SIGTERM', () => void stop());
process.on('SIGINT', () => void stop());

try {
  await run(
    [
      cli,
      'create',
      'cms',
      '--yes',
      '--template',
      'cms',
      '--no-install',
      '--no-git',
      '--author',
      'CMS test <cms-ux@example.test>',
    ],
    temp,
  );
  const config = join(root, 'bieberkit.config.ts');
  const projectConfig = readFileSync(config, 'utf8');
  assert(projectConfig.includes("supported: ['en']"), 'Expected the stock CMS locales in the project config.');
  const blockPlugin = '@example/plugin-journal';
  const blockRoot = join(root, 'node_modules', blockPlugin);
  mkdirSync(blockRoot, { recursive: true });
  writeFileSync(
    join(blockRoot, 'package.json'),
    JSON.stringify({
      name: blockPlugin,
      type: 'module',
      exports: { '.': './index.js', './content': './content.js' },
    }),
  );
  writeFileSync(
    join(blockRoot, 'content.js'),
    `
    import { contentFieldOptions, defineBlock } from '@bieberkit/content';
    export const blocks = [defineBlock({
      type: 'journal.card', schema: contentFieldOptions().zod, render: () => 'Registered journal card',
    })];
  `,
  );
  writeFileSync(
    join(blockRoot, 'index.js'),
    `
    import { definePlugin } from '@bieberkit/core';
    import { blocks } from './content.js';
    export default definePlugin({ name: '${blockPlugin}', version: '0.1.0', core: '*', dialects: ['sqlite'], blocks });
  `,
  );
  writeFileSync(
    config,
    projectConfig
      .replace("supported: ['en']", "supported: ['en', 'vi', 'zh']")
      .replace('plugins: [', `plugins: ['${blockPlugin}',`),
  );
  const siteLocales = join(root, 'apps/site/src/locales.ts');
  const localeModule = readFileSync(siteLocales, 'utf8');
  assert(localeModule.includes('supportedLocales: readonly string[] = ["en"]'), 'Expected the stock CMS site locales.');
  writeFileSync(siteLocales, localeModule.replace('["en"]', '["en","vi","zh"]'));
  for (const folder of ['packages', 'plugins']) {
    for (const name of readdirSync(join(repository, folder))) {
      const location = join(repository, folder, name);
      let pkg;
      try {
        pkg = JSON.parse(readFileSync(join(location, 'package.json'), 'utf8'));
      } catch (error) {
        if (error.code === 'ENOENT' || error.code === 'ENOTDIR') continue;
        throw error;
      }
      link(location, join(root, 'node_modules', pkg.name));
      if (folder === 'plugins') link(location, join(root, 'apps/admin/node_modules', pkg.name));
    }
  }
  for (const name of [
    'vite',
    'nitro',
    'srvx',
    'react',
    'react-dom',
    '@vitejs/plugin-react',
    '@tanstack/react-router',
    '@tanstack/react-start',
  ]) {
    link(join(repository, 'node_modules', name), join(root, 'node_modules', name));
  }
  link(join(repository, 'packages/admin-antd/node_modules/antd'), join(root, 'node_modules/antd'));
  mkdirSync(join(root, 'data'), { recursive: true });
  for (const command of ['migrate:make', 'migrate', 'db:seed', 'client:generate']) await run([cli, command], root);
  const stockSite = join(root, 'apps/site');
  const consentSite = join(root, 'apps/site-consent');
  cpSync(stockSite, consentSite, { recursive: true });
  const scripts = join(consentSite, 'src/optional-scripts.ts');
  const original = readFileSync(scripts, 'utf8');
  assert(original.includes('{ analytics: [], marketing: [] }'), 'Expected optional scripts to default to off.');
  writeFileSync(
    scripts,
    original.replace(
      '{ analytics: [], marketing: [] }',
      "{ analytics: ['/analytics.js'], marketing: ['/marketing.js'] }",
    ),
  );
  mkdirSync(join(consentSite, 'public'), { recursive: true });
  for (const purpose of ['analytics', 'marketing']) {
    writeFileSync(
      join(consentSite, 'public', purpose + '.js'),
      'document.documentElement.dataset.' + purpose + " = 'loaded';",
    );
  }
  await run([vite, 'build'], join(root, 'apps/admin'));
  await run([join(repository, 'tools/check-admin-size.ts'), join(root, 'apps/admin/dist')], repository);
  await run([vite, 'build'], stockSite);
  await run([vite, 'build'], consentSite);
  const web = launch(['apps/server/src/main.ts', 'dev'], root);
  await ready(api + '/health/ready', web.child);
  const siteEnv = {
    ...env,
    APP_ENV: 'production',
    SITE_API_URL: api,
    NITRO_HOST: '127.0.0.1',
  };
  const nitro = launch(['.output/server/index.mjs'], stockSite, { ...siteEnv, NITRO_PORT: '4411' });
  await ready(site + '/en/', nitro.child);
  const consent = launch(['.output/server/index.mjs'], consentSite, { ...siteEnv, NITRO_PORT: '4413' });
  await ready('http://127.0.0.1:4413/en/', consent.child);
  console.log('CMS UX fixture ready: ' + root);
  const [code] = await Promise.race([web.exited, nitro.exited, consent.exited]);
  if (!stopping) process.exitCode = code === 0 ? 1 : (code ?? 1);
} finally {
  await stop();
}
