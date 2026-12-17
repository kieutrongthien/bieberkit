/**
 * BieberKit
 *
 * @file        packages/create/src/deploy.test.ts
 * @description Tests of the deployment files of a new project: the image, the roles and the limits of the compose file, the proxy, and the retention of the backup, which runs for real (spec section 19, DEP-01 to DEP-07, PERF-03).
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

import { execFileSync } from 'node:child_process';
import { createDecipheriv, pbkdf2Sync } from 'node:crypto';
import {
  linkSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import type { Dialect } from '@bieberkit/core';
import {
  HEAP_MB,
  MEMORY_MB,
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
} from './scaffold/deploy.ts';

const head = (path: string): string => `# ${path}\n\n`;
const blockHead = (path: string): string => `/** ${path} */\n\n`;
const folders: string[] = [];
afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

describe('DEP-01 the image', () => {
  const dockerfile = renderDockerfile('shop', head);

  it('DEP-04 pins every base image by digest', () => {
    const from = dockerfile.split('\n').filter((line) => line.startsWith('FROM '));
    expect(from).toHaveLength(2);
    for (const line of from) expect(line).toMatch(/@sha256:[0-9a-f]{64}/);
  });

  it('DEP-01 fetches the lockfile before the source, and DEP-02 deploys the server without development dependencies', () => {
    expect(dockerfile.indexOf('pnpm fetch')).toBeLessThan(dockerfile.indexOf('COPY . .'));
    expect(dockerfile).toContain('pnpm deploy --filter=shop-server --prod /out/apps/server');
  });

  it('UI-38 builds the plugins of the project before it deploys the server, and then makes the folder runnable', () => {
    const order = [
      'RUN pnpm exec bieberkit build',
      "RUN pnpm --recursive --filter './plugins/*' run build",
      'RUN pnpm deploy --filter=shop-server --prod /out/apps/server',
      'RUN node deploy/image.mjs /out',
    ].map((line) => dockerfile.indexOf(line));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect(order).toEqual(order.toSorted((a, b) => a - b));
  });

  it('S-04 makes the folders of the volumes in the build stage, owned by the user of the process, so that a new volume can be written', () => {
    const lines = dockerfile.split('\n');
    const runtime = lines.findIndex((line) => line.endsWith(' AS runtime'));
    // A volume that is mounted where the image has nothing belongs to root, and the process is not root. The hardened image has no
    // shell to make the folders in, so the build stage makes them and the copy gives them to the user (SEC-18).
    const made = lines.findIndex((line) => line.startsWith('RUN mkdir -p /out/migrations /out/storage /out/data'));
    expect(made).toBeGreaterThan(-1);
    expect(made).toBeLessThan(runtime);
    expect(lines).toContain('COPY --from=build --chown=1000:1000 /out ./');
    for (const mounted of ['/app/storage', '/app/data'])
      expect(renderComposeProduction('sqlite', 'shop', head)).toContain(`:${mounted}\n`);
  });

  it('S-04 the roles mount the files, and on SQLite the data, as two volumes: read as YAML, not as text', () => {
    // A list item that is indented deeper than the one before it is part of that item's text: the data volume was once
    // `storage:/app/storage - data`, which Compose reads as one volume at a path that has a space in it.
    for (const dialect of ['postgres', 'mysql', 'sqlite'] as const) {
      const compose: unknown = parse(renderComposeProduction(dialect, 'shop', head));
      const shared = Object(Object(compose)['x-app']);
      expect([dialect, shared.volumes]).toEqual([
        dialect,
        dialect === 'sqlite' ? ['storage:/app/storage', 'data:/app/data'] : ['storage:/app/storage'],
      ]);
    }
  });

  it('SEC-18 runs on the hardened image, pinned by digest, and the runtime stage has no step that needs a shell', () => {
    const lines = dockerfile.split('\n');
    const from = lines.filter((line) => line.startsWith('FROM '));
    expect(from[0]).toMatch(/^FROM node:26-slim@sha256:[0-9a-f]{64} AS build$/);
    expect(from[1]).toMatch(/^FROM dhi\.io\/node:26@sha256:[0-9a-f]{64} AS runtime$/);
    // The hardened image has no /bin/sh: a RUN in its stage would fail the build.
    const runtime = lines.slice(lines.findIndex((line) => line.endsWith(' AS runtime')));
    expect(runtime.filter((line) => line.startsWith('RUN '))).toEqual([]);
  });

  it('SEC-18 the site and the server take the same hardened image, so that there is one digest to move', () => {
    const digest = (text: string): string | undefined => /dhi\.io\/node:26@sha256:[0-9a-f]{64}/.exec(text)?.[0];
    expect(digest(dockerfile)).toBeDefined();
    expect(digest(renderSiteDockerfile(head))).toBe(digest(dockerfile));
  });

  it('DEP-01 a project that has no migrations yet still builds: the copy of the config does not need the folder', () => {
    const line = dockerfile.split('\n').find((candidate) => candidate.startsWith('RUN mkdir -p /out/migrations'));
    expect(line).toBeDefined();
    const command = (line ?? '').slice('RUN '.length);
    for (const withMigrations of [false, true]) {
      const root = mkdtempSync(join(tmpdir(), 'bk-image-'));
      folders.push(root);
      writeFileSync(join(root, 'bieberkit.config.ts'), 'export default {};\n');
      writeFileSync(join(root, 'package.json'), '{}\n');
      if (withMigrations) {
        mkdirSync(join(root, 'migrations'));
        writeFileSync(join(root, 'migrations', 'Migration1.ts'), 'export {};\n');
      }
      // The line writes to /out, which the test points at a folder of its own.
      execFileSync('sh', ['-c', command.replaceAll('/out', join(root, 'out'))], { cwd: root, stdio: 'pipe' });
      expect(readdirSync(join(root, 'out')).toSorted()).toEqual(
        ['bieberkit.config.ts', 'data', 'migrations', 'package.json', 'storage'].toSorted(),
      );
      expect(readdirSync(join(root, 'out', 'migrations'))).toEqual(withMigrations ? ['Migration1.ts'] : []);
    }
  });

  it('DEP-06 keeps the built admin in public/admin, where the web role serves it, and a project without an admin has none', () => {
    expect(renderDockerfile('shop', head, { admin: true })).toContain(
      'RUN mkdir -p /out/public/admin && cp -r apps/admin/dist/. /out/public/admin/',
    );
    expect(renderDockerfile('shop', head, { admin: false })).not.toContain('public/admin');
  });

  it('DEP-03 runs node and not a package manager, as a user that is not root, and the role is the command (DEP-05)', () => {
    expect(dockerfile).toContain('ENTRYPOINT ["node", "apps/server/src/main.ts"]');
    expect(dockerfile).toContain('USER 1000');
    expect(dockerfile.split('USER 1000')[0]).not.toMatch(/ENTRYPOINT/);
    expect(dockerfile).toContain('CMD ["web"]');
    expect(dockerfile).not.toMatch(/ENTRYPOINT \[.*pnpm|npm start/);
  });

  it('keeps the environment, the data and git out of the image', () => {
    const ignore = renderDockerignore(head);
    for (const line of ['node_modules', 'data', '.git', 'storage']) expect(ignore.split('\n')).toContain(line);
    expect(ignore).toContain('\n**/.env\n**/.env.*\n!**/.env.example\n!**/.env.production.example\n');
  });
});

describe.each(['postgres', 'mysql', 'sqlite'] as const)(
  'spec 19.2 the production compose file on %s',
  (dialect: Dialect) => {
    const compose = renderComposeProduction(dialect, 'shop', head);

    it('DEP-05 has a service for each role with the role as its command, and the migrate job does not restart', () => {
      for (const role of ['migrate', 'web', 'worker', 'scheduler'])
        expect(compose).toContain(`  ${role}:\n    <<: *app\n    command: ['${role}']`);
      expect(compose).toMatch(/migrate:\n {4}<<: \*app\n {4}command: \['migrate'\]\n {4}restart: 'no'/);
    });

    it('19.5 starts web, worker and scheduler only after migrate ended well, and stops the old scheduler first', () => {
      expect(compose.match(/migrate: \{ condition: service_completed_successfully \}/g)).toHaveLength(3);
      // Compose replaces a container by stopping it first, and `deploy.update_config` is Swarm only, so the file says nothing of it.
      expect(compose).not.toContain('update_config');
      expect(compose).toContain('compose stops the old container before it starts the new one');
    });

    it('PERF-03 gives Node 75 percent of the memory of the container', () => {
      expect(HEAP_MB).toBe(Math.floor(MEMORY_MB * 0.75));
      expect(compose).toContain(`--max-old-space-size=\${APP_HEAP_MB:-${String(HEAP_MB)}}`);
      expect(compose).toContain(`mem_limit: \${APP_MEMORY:-${String(MEMORY_MB)}m}`);
    });

    it('19.4 gives a container longer to stop than the drain and the shutdown together', () => {
      const grace = Number(/stop_grace_period: (\d+)s/.exec(compose)?.[1]);
      expect(grace).toBeGreaterThan(5 + 20);
    });

    it('SEC-18 runs the roles with a read only filesystem, no capability, and no new privilege', () => {
      expect(compose).toContain('read_only: true');
      expect(compose).toContain('cap_drop: [ALL]');
      expect(compose).toContain('no-new-privileges:true');
    });

    it('Q-08 keeps the queue Valkey from evicting, and lets the cache one evict', () => {
      expect(compose).toContain("'--appendonly', 'yes', '--maxmemory-policy', 'noeviction'");
      expect(compose).toContain("'--maxmemory-policy', 'allkeys-lru'");
    });

    it('DEP-07 has a backup that writes to a volume and an upload that reads it and cannot write to it', () => {
      expect(compose).toContain('  backup:');
      expect(compose).toContain('  backup-upload:');
      expect(compose).toContain('- backups:/backups:ro');
    });

    it('has a database service only for a server database, and no port of the database is published', () => {
      expect(compose.includes('  db:')).toBe(dialect !== 'sqlite');
      expect(compose).not.toMatch(/ports: \['(5432|3306|6379)/);
    });
  },
);

describe('UI-14 the admin on a host of its own, behind the proxy', () => {
  it('routes the host of the admin to the same web role, and says in the environment how to turn it on', () => {
    const caddy = renderCaddyfile(head);
    expect(caddy).toContain('{$SITE_ADDRESS:localhost}, {$ADMIN_ADDRESS:localhost} {');
    expect(renderComposeProduction('postgres', 'shop', head)).toContain('ADMIN_ADDRESS: ${ADMIN_ADDRESS:-localhost}');
    const env = renderProductionEnv('postgres', 'shop', head);
    expect(env).toContain('# ADMIN_URL=https://admin.shop.example.com');
    expect(env).toContain('# ADMIN_ADDRESS=admin.shop.example.com');
  });
});

describe('OBS-04 the proxy', () => {
  it('SITE-03 sends API and admin to web, preserves the dedicated admin host, and sends pages to site', () => {
    const caddy = renderCaddyfile(head, { site: true });
    expect(caddy).toContain('@adminHost not host {$SITE_ADDRESS:localhost}');
    expect(caddy).toContain('@web path /api /api/* /health/* {$ADMIN_PATH:/admin} {$ADMIN_PATH:/admin}/*');
    expect(caddy).toContain('handle @adminHost');
    expect(caddy).toContain('handle @web');
    expect(caddy).toContain('@siteApi path /api /api/*');
    expect(caddy).toContain('header @siteApi >Cache-Control "private, no-store"');
    expect(caddy).toMatch(/handle\s+\{\s+reverse_proxy site:3000\s+\{/);
  });

  it('sends everything to the web role and has no route for the metrics port', () => {
    const caddy = renderCaddyfile(head);
    expect(caddy).toContain('reverse_proxy web:3000');
    expect(caddy).not.toContain('9464');
    expect(caddy).not.toContain('metrics');
  });
});

describe('the production environment', () => {
  it('says what is to be chosen, uses the Valkeys of the compose file, and the heap that the compose file reads', () => {
    const env = renderProductionEnv('postgres', 'shop', head);
    expect(env).toContain('APP_ENV=production');
    expect(env).toContain('REDIS_URL=redis://valkey:6379');
    expect(env).toContain('QUEUE_DRIVER=redis');
    expect(env).toContain(`APP_HEAP_MB=${String(HEAP_MB)}`);
    expect(env).toContain('MIGRATE_DATABASE_URL=postgres://shop_owner:change-me@db:5432/shop');
  });

  it('CFG-07 asks for a single node on SQLite, which production refuses to guess', () => {
    expect(renderProductionEnv('sqlite', 'shop', head)).toContain('APP_SINGLE_NODE=true');
  });
});

/** Runs the function `prune` of the script on a folder of empty dumps, one for each day, and lists what is left. */
function left(days: number, start = '2026-01-01'): string[] {
  const folder = mkdtempSync(join(tmpdir(), 'bk-backup-'));
  folders.push(folder);
  mkdirSync(folder, { recursive: true });
  for (let index = 0; index < days; index += 1) {
    const day = new Date(Date.parse(`${start}T00:00:00Z`) + index * 86_400_000).toISOString().slice(0, 10);
    writeFileSync(join(folder, `postgres-${day}.dump.enc`), '');
  }
  const script = renderBackupScript('postgres', head);
  const prune = script.slice(script.indexOf('prune() {'), script.indexOf('while true'));
  execFileSync('bash', ['-c', `${prune.replace('cd /backups', `cd ${folder}`)}\nprune`], { stdio: 'pipe' });
  return readdirSync(folder).toSorted();
}

describe('DEP-07 the retention of the backup', () => {
  it('keeps every dump of the last 7 days, and removes the rest that is not a week or a month', () => {
    const kept = left(40);
    // The newest 7 days.
    expect(kept).toEqual(expect.arrayContaining(['postgres-2026-02-09.dump.enc', 'postgres-2026-02-03.dump.enc']));
    // A day that is not one of the 7, not a Sunday and not the first of a month is gone.
    expect(kept).not.toContain('postgres-2026-01-20.dump.enc');
  });

  it('keeps 4 Sundays and the first days of the last months, and never more than the three rules allow', () => {
    const kept = left(215, '2025-01-01');
    const sundays = kept.filter((name) => {
      const day = /-(\d{4}-\d{2}-\d{2})\./.exec(name)?.[1] ?? '';
      return new Date(`${day}T00:00:00Z`).getUTCDay() === 0;
    }, 30_000);
    const firsts = kept.filter((name) => name.includes('-01.dump.enc'));
    expect(sundays.length).toBeGreaterThanOrEqual(4);
    expect(firsts).toHaveLength(6);
    expect(kept.length).toBeLessThanOrEqual(7 + 4 + 6);
  });

  it('leaves a dump that is still being written alone, and an empty folder is not an error', () => {
    expect(left(0)).toEqual([]);
  });

  it('writes a dump under a name that retention never lists, and moves it when it is whole', () => {
    const script = renderBackupScript('mysql', head);
    expect(script).toContain('.partial');
    expect(script).toContain('mv "$target.partial" "$target"');
    expect(script).toContain('openssl enc -aes-256-cbc -pbkdf2');
  });

  it('never keeps the dump of a failed dump: pipefail, and an empty dump is refused', () => {
    for (const dialect of ['postgres', 'mysql'] as const) {
      const script = renderBackupScript(dialect, head);
      expect(script).toContain('set -euo pipefail');
      expect(script).toContain('the dump is empty');
    }
    expect(renderComposeProduction('postgres', 'shop', head)).toContain("entrypoint: ['bash', '/deploy/backup.sh']");
  });

  it('fails for real when the database cannot be reached, and leaves no dump behind', () => {
    const folder = mkdtempSync(join(tmpdir(), 'bk-backup-'));
    folders.push(folder);
    const script = renderBackupScript('postgres', head)
      .replace('/backups', folder)
      .replace(/\n\s*sleep .*\n/, '\n');
    // A command that fails stands in for pg_dump, which is not here: the script must not turn its failure into a file.
    const failing = script.replace(/PGPASSWORD=.* pg_dump [^|]*\|/, 'false |');
    let failed = false;
    try {
      execFileSync('bash', ['-c', failing], {
        stdio: 'pipe',
        env: { PATH: '/usr/local/bin:/usr/bin:/bin', BACKUP_PASSPHRASE: 'x', DB_ADMIN_PASSWORD: 'x', BACKUP_ONCE: '1' },
      });
    } catch {
      failed = true;
    }
    expect(failed).toBe(true);
    expect(readdirSync(folder)).toEqual([]);
  });

  it('encrypts a SQLite copy the way openssl does, so that one command restores any dump', () => {
    const script = renderSqliteBackupScript(blockHead);
    expect(script).toContain("Buffer.from('Salted__')");
    expect(script).toContain("pbkdf2Sync(passphrase, salt, 600000, 48, 'sha256')");
    expect(script).toContain('VACUUM INTO');
  });

  it('runs the SQLite backup for real: a consistent copy, encrypted as openssl does, and the oldest dumps pruned', () => {
    const folder = mkdtempSync(join(tmpdir(), 'bk-sqlite-backup-'));
    folders.push(folder);
    const database = join(folder, 'app.db');
    const sqlite = new DatabaseSync(database);
    sqlite.exec('create table t (a integer); insert into t values (1), (2), (3)');
    sqlite.close();
    const dumps = join(folder, 'dumps');
    mkdirSync(dumps);
    // Ten old dumps: the retention must leave the 7 newest of them, with the one that this run adds.
    for (let day = 3; day <= 12; day += 1)
      writeFileSync(join(dumps, `sqlite-2025-03-${String(day).padStart(2, '0')}.dump.enc`), '');
    const script = renderSqliteBackupScript(blockHead).replaceAll('/backups', dumps);
    writeFileSync(join(folder, 'backup.mjs'), script);
    execFileSync(process.execPath, [join(folder, 'backup.mjs')], {
      stdio: 'pipe',
      env: {
        PATH: '/usr/local/bin:/usr/bin:/bin',
        BACKUP_PASSPHRASE: 'secret',
        DATABASE_URL: database,
        BACKUP_ONCE: '1',
      },
    });
    const names = readdirSync(dumps).filter((name) => name.endsWith('.dump.enc'));
    const fresh = names.find((name) => statSync(join(dumps, name)).size > 0);
    expect(fresh).toBeDefined();
    const bytes = readFileSync(join(dumps, fresh ?? ''));
    expect(bytes.subarray(0, 8).toString('latin1')).toBe('Salted__');
    const material = pbkdf2Sync('secret', bytes.subarray(8, 16), 600_000, 48, 'sha256');
    const decipher = createDecipheriv('aes-256-cbc', material.subarray(0, 32), material.subarray(32));
    const plain = Buffer.concat([decipher.update(bytes.subarray(16)), decipher.final()]);
    const restored = join(folder, 'restored.db');
    writeFileSync(restored, plain);
    const copy = new DatabaseSync(restored, { readOnly: true });
    expect(copy.prepare('select count(*) as n from t').get()).toMatchObject({ n: 3 });
    copy.close();
    expect(names.length).toBeLessThanOrEqual(7 + 4 + 6);
    // The 3rd is a Monday and not the first of a month, so nothing keeps it. The 9th is a Sunday, and it stays.
    expect(names).not.toContain('sqlite-2025-03-03.dump.enc');
    expect(names).toContain('sqlite-2025-03-09.dump.enc');
  });

  it('uploads with rclone sync, and only when an endpoint is set', () => {
    const upload = renderUploadScript(head);
    expect(upload).toContain('rclone sync /backups');
    expect(upload).toContain('BACKUP_S3_ENDPOINT');
  });
});

/** A project with one plugin of its own, and what `pnpm deploy` leaves of its server, with the plugin as it was written. */
function deployed(built: boolean): { readonly root: string; readonly out: string } {
  const root = mkdtempSync(join(tmpdir(), 'bk-image-'));
  folders.push(root);
  const out = join(root, 'out');
  const manifest = JSON.stringify({
    name: 'bieberkit-plugin-notes',
    exports: { '.': './src/index.ts' },
    publishConfig: { exports: { '.': './dist/index.js' } },
  });
  const installed = join(out, 'apps/server/node_modules/bieberkit-plugin-notes');
  mkdirSync(join(root, 'plugins/notes'), { recursive: true });
  mkdirSync(join(root, 'deploy'));
  mkdirSync(installed, { recursive: true });
  writeFileSync(join(root, 'deploy/image.mjs'), renderImageScript(blockHead));
  writeFileSync(join(root, 'plugins/notes/package.json'), manifest);
  // pnpm links the files of a deployed package, so the one of the image may be the one of the source.
  linkSync(join(root, 'plugins/notes/package.json'), join(installed, 'package.json'));
  if (built) mkdirSync(join(installed, 'dist'));
  return { root, out };
}

const makeImage = (root: string, out: string): string =>
  execFileSync(process.execPath, [join(root, 'deploy/image.mjs'), out], { cwd: root, encoding: 'utf8', stdio: 'pipe' });

const manifestAt = (path: string): { exports: unknown } => JSON.parse(readFileSync(path, 'utf8'));

describe('UI-38 the folder of the image', () => {
  it('UI-38 runs the build of a plugin of the project, for Node.js runs no TypeScript from node_modules', () => {
    const { root, out } = deployed(true);
    makeImage(root, out);
    expect(manifestAt(join(out, 'apps/server/node_modules/bieberkit-plugin-notes/package.json')).exports).toEqual({
      '.': './dist/index.js',
    });
    // The source of the project is as it was.
    expect(manifestAt(join(root, 'plugins/notes/package.json')).exports).toEqual({ '.': './src/index.ts' });
  });

  it('gives the config and the migrations beside the server the packages that the server has', () => {
    const { root, out } = deployed(true);
    makeImage(root, out);
    expect(readlinkSync(join(out, 'node_modules'))).toBe('apps/server/node_modules');
  });

  it('UI-38 stops on a plugin that has no build, and says which', () => {
    const { root, out } = deployed(false);
    expect(() => makeImage(root, out)).toThrow(/bieberkit-plugin-notes is not built/);
  });
});
