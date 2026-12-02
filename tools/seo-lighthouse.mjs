/**
 * BieberKit
 *
 * @file        tools/seo-lighthouse.mjs
 * @description Runs Lighthouse CI and browser timing against the generated CMS reference site.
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
import { accessSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { chromium } from '@playwright/test';

const repository = resolve(import.meta.dirname, '..');
const cli = join(repository, 'packages/cli/dist/bin.js');
const nodeModules = join(repository, 'node_modules');
const vite = join(nodeModules, 'vite/bin/vite.js');
const lhci = join(nodeModules, '@lhci/cli/src/cli.js');
const config = join(repository, 'tools/seo-lighthouse.cjs');
const email = 'seo-fixture@example.test';
const password = 'Fixture1!' + randomBytes(18).toString('base64url');
const home = { title: 'Welcome to your CMS', path: '/en/' };
const article = { title: 'Your first article', path: '/en/sample-post' };
const pages = [home, article];
const anchor = 'Back to top';

function link(target, destination) {
  mkdirSync(dirname(destination), { recursive: true });
  symlinkSync(target, destination, process.platform === 'win32' ? 'junction' : 'dir');
}

async function port() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  server.close();
  await once(server, 'close');
  assert(address !== null && typeof address === 'object');
  return address.port;
}

function launch(args, cwd, env) {
  const child = spawn(process.execPath, args, { cwd, env, stdio: 'inherit' });
  return { child, exited: once(child, 'exit') };
}

async function run(args, cwd, env) {
  const { exited } = launch(args, cwd, env);
  const [code, signal] = await exited;
  assert.equal(code, 0, args[0] + ' failed' + (signal === null ? '' : ' with ' + signal));
}

async function ready(url, child, title) {
  for (let attempt = 0; attempt < 100; attempt++) {
    assert(child.exitCode === null, 'Server stopped while waiting for ' + url);
    const reply = await fetch(url, { signal: AbortSignal.timeout(2000) }).catch(() => undefined);
    if (reply?.ok && (title === undefined || (await reply.text()).includes(title))) return;
    await reply?.body?.cancel().catch(() => undefined);
    await setTimeout(100);
  }
  throw new Error('The fixture did not serve ' + url);
}

function linkPackages(root) {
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
    link(join(nodeModules, name), join(root, 'node_modules', name));
  }
}

async function verifyStarter(site, browser) {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    assert.equal((await page.goto(site + home.path))?.status(), 200);
    await page.getByRole('heading', { name: home.title, level: 1 }).waitFor();
    const menu = page.getByRole('navigation', { name: 'Main navigation' });
    assert.equal(await menu.getByRole('link', { name: 'Home', exact: true }).getAttribute('href'), home.path);
    await menu.getByRole('link', { name: 'Sample article', exact: true }).click();
    await page.waitForURL(site + article.path);
    await page.getByRole('heading', { name: article.title, level: 1 }).waitFor();
    const theme = page.locator('.bk-theme');
    assert(await theme.evaluate((element) => getComputedStyle(element).getPropertyValue('--bk-site-paper').trim()));
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), site + article.path);
    const metadata = await page.locator('script[type="application/ld+json"]').allTextContents();
    assert(metadata.some((entry) => JSON.parse(entry)['@type'] === 'Article'));
  } finally {
    await page.close();
  }
}

async function measureInteraction(url, browser) {
  const page = await browser.newPage();
  try {
    await page.addInitScript(() => {
      globalThis.bkInteractionDurations = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.interactionId > 0) globalThis.bkInteractionDurations.push(entry.duration);
        }
      }).observe({ type: 'event', buffered: true, durationThreshold: 16 });
    });
    const samples = [];
    for (let attempt = 0; attempt < 3; attempt++) {
      const reply = await page.goto(url);
      assert.equal(reply?.status(), 200);
      await page.getByRole('link', { name: anchor }).click();
      await page.waitForFunction(() => performance.interactionCount > 0);
      const sample = await page.evaluate(async () => {
        await new Promise((paint) => requestAnimationFrame(() => requestAnimationFrame(paint)));
        // Chromium omits event durations below the reporting threshold. Use that threshold as the upper bound.
        return Math.max(16, ...globalThis.bkInteractionDurations);
      });
      samples.push(sample);
    }
    const p75 = samples.toSorted((a, b) => a - b)[Math.ceil(samples.length * 0.75) - 1];
    console.log(url + ' lab interaction p75 ≤ ' + p75 + ' ms');
    assert(p75 < 200, 'Expected the fixture link interaction to paint in under 200 ms');
  } finally {
    await page.close();
  }
}

for (const file of [cli, vite, lhci, chromium.executablePath()]) accessSync(file);
const temp = mkdtempSync(join(tmpdir(), 'bk-seo-'));
const root = join(temp, 'cms');
const siteDir = join(root, 'apps/site');
const children = [];
let browser;
try {
  const [apiPort, sitePort, metricsPort] = await Promise.all([port(), port(), port()]);
  const api = 'http://127.0.0.1:' + apiPort;
  const site = 'http://127.0.0.1:' + sitePort;
  const token = randomBytes(32).toString('base64url');
  const env = {
    ...process.env,
    APP_ENV: 'development',
    APP_URL: api,
    APP_PORT: String(apiPort),
    METRICS_PORT: String(metricsPort),
    DATABASE_URL: join(temp, 'cms.sqlite'),
    CACHE_DRIVER: 'memory',
    LOG_LEVEL: 'error',
    SITE_URL: site,
    SITE_SERVICE_TOKEN: token,
    SITE_REVALIDATE_SECRET: randomBytes(32).toString('base64url'),
    USERS_ADMIN_EMAIL: email,
    USERS_ADMIN_PASSWORD: password,
  };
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
      'BieberKit fixture <seo-fixture@example.test>',
    ],
    temp,
    env,
  );
  assert(readFileSync(join(root, 'bieberkit.config.ts'), 'utf8').includes('@bieberkit/plugin-pages'));
  linkPackages(root);
  mkdirSync(join(root, 'data'), { recursive: true });
  for (const command of ['migrate:make', 'migrate', 'db:seed', 'client:generate']) {
    await run([cli, command], root, env);
  }
  await run([vite, 'build'], siteDir, env);
  const web = launch(['apps/server/src/main.ts', 'dev'], root, env);
  children.push(web);
  await ready(api + '/health/ready', web.child);
  const nitro = launch(['.output/server/index.mjs'], siteDir, {
    ...env,
    APP_ENV: 'production',
    SITE_API_URL: api,
    NITRO_HOST: '127.0.0.1',
    NITRO_PORT: String(sitePort),
  });
  children.push(nitro);
  for (const page of pages) await ready(site + page.path, nitro.child, page.title);
  const urls = pages.map(({ path }) => site + path);
  const chromeEnv = { ...env, CHROME_PATH: chromium.executablePath() };
  await run([lhci, 'collect', '--config=' + config, ...urls.map((url) => '--url=' + url)], temp, chromeEnv);
  await run([lhci, 'assert', '--config=' + config, '--includePassedAssertions'], temp, chromeEnv);
  browser = await chromium.launch({ args: ['--no-sandbox'] });
  await verifyStarter(site, browser);
  for (const url of urls) await measureInteraction(url, browser);
} finally {
  await browser?.close();
  for (const { child } of children) child.kill('SIGTERM');
  await Promise.all(children.map(({ exited }) => exited));
  rmSync(temp, { recursive: true, force: true });
}
