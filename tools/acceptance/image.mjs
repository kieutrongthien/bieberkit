/**
 * BieberKit
 *
 * @file        tools/acceptance/image.mjs
 * @description The acceptance of the server image (SEC-18, SEC-19): from the packed packages, a project is built into the image of its Dockerfile with an SBOM and a provenance attestation, the image runs as its roles do, and Trivy finds no fixable high or critical vulnerability in it.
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

// Usage: pnpm test:image (after pnpm build). Needs pnpm, Docker with BuildKit, and a network for the images and the database of Trivy.
// IMAGE_KEEP=1 keeps the temporary folder, to look at what was made.
//
// Only in the temporary project made here, the tarballs of the packages are in `vendor/`, and `blockExoticSubdeps` is false so that a
// dependency may name a file; the Dockerfile is the generated one, with one line that copies `vendor/` before the packages are fetched.

import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { check, overridesOf, packAll, run, scaffold, step } from './lib.mjs';

// Trivy 0.77.0 (2026-12-01), Apache-2.0, by digest (SEC-13). The database comes from ghcr.io: its default mirror was too slow to use.
const TRIVY =
  'ghcr.io/aquasecurity/trivy:0.77.0@sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36';
const DATABASE = 'ghcr.io/aquasecurity/trivy-db:2';
// BuildKit v0.35.1 (2026-11-19), Apache-2.0, by digest. The driver `docker` of a runner makes no attestation and no OCI archive, so
// the build has a builder of its own, which behaves the same on every machine.
const BUILDKIT = 'moby/buildkit:v0.35.1@sha256:baf6138eb8c37644800c7c913fba051e840ebb9ba13eaf92d92ef9a1712d0b4c';

const WORK = mkdtempSync(join(tmpdir(), 'bk-image-'));
const NAME = `bk-image-check-${process.pid}`;
const BUILDER = `${NAME}-builder`;
const docker = (...args) => run('docker', args, WORK);

/** The manifests that an OCI archive holds: the image, and the attestations that BuildKit attached to it. */
function attestationsOf(archive) {
  const layout = join(WORK, 'oci');
  mkdirSync(layout);
  run('tar', ['-xf', archive, '-C', layout], WORK);
  const blob = (digest) => JSON.parse(readFileSync(join(layout, 'blobs', 'sha256', digest.split(':')[1]), 'utf8'));
  const found = [];
  for (const entry of blob(JSON.parse(readFileSync(join(layout, 'index.json'), 'utf8')).manifests[0].digest)
    .manifests ?? []) {
    if (entry.annotations?.['vnd.docker.reference.type'] !== 'attestation-manifest') continue;
    for (const layer of blob(entry.digest).layers) found.push(layer.annotations?.['in-toto.io/predicate-type']);
  }
  return { layout, found };
}

/** The address that Docker published a port of the container at. */
const addressOf = (container) => `http://127.0.0.1:${docker('port', container, '3000/tcp').trim().split(':').pop()}`;

async function waitFor(what, probe, seconds = 90) {
  const until = Date.now() + seconds * 1000;
  for (;;) {
    try {
      if (await probe()) return;
    } catch {
      // Not there yet.
    }
    if (Date.now() > until) throw new Error(`${what} did not come in ${seconds} s.`);
    await new Promise((done) => setTimeout(done, 500));
  }
}

async function main() {
  step('pack every package');
  const packs = packAll(WORK);
  check(packs.size > 20, `${packs.size} packages packed`);

  step(`create a project outside the repository, in ${WORK}`);
  const root = scaffold(WORK, packs, [
    '--db',
    'sqlite',
    '--yes',
    '--no-install',
    '--no-git',
    '--author',
    'Test <test@example.com>',
  ]);
  check(!existsSync(join(root, 'migrations')), 'a new project has no migrations folder');
  mkdirSync(join(root, 'vendor'));
  const vendored = new Map();
  for (const [name, file] of packs) {
    cpSync(file, join(root, 'vendor', basename(file)));
    vendored.set(name, `./vendor/${basename(file)}`);
  }
  const workspace = join(root, 'pnpm-workspace.yaml');
  const written = readFileSync(workspace, 'utf8');
  check(written.includes('blockExoticSubdeps: true'), 'the new project blocks exotic dependencies');
  writeFileSync(
    workspace,
    `${written.replace('blockExoticSubdeps: true', 'blockExoticSubdeps: false # this temporary project only: the tarballs are files')}${overridesOf(vendored, (file) => `file:${file}`)}`,
  );
  const dockerfile = join(root, 'Dockerfile');
  const generated = readFileSync(dockerfile, 'utf8');
  const copy = 'COPY pnpm-lock.yaml pnpm-workspace.yaml ./\n';
  check(generated.includes(copy), 'the Dockerfile copies the lockfile before it fetches');
  writeFileSync(dockerfile, generated.replace(copy, `${copy}COPY vendor ./vendor\n`));
  run('pnpm', ['install', '--reporter=silent'], root);
  check(existsSync(join(root, 'pnpm-lock.yaml')), 'the new project installs and has a lockfile');

  step('build the image with an SBOM and a provenance attestation');
  docker('buildx', 'create', '--name', BUILDER, '--driver', 'docker-container', '--driver-opt', `image=${BUILDKIT}`);
  const archive = join(WORK, 'image.tar');
  docker(
    'buildx',
    'build',
    '--builder',
    BUILDER,
    '--sbom=true',
    '--provenance=mode=max',
    '--output',
    `type=oci,dest=${archive}`,
    root,
  );
  check(existsSync(archive), 'the Dockerfile builds to the end, with no migrations folder');
  const { layout, found } = attestationsOf(archive);
  check(found.includes('https://spdx.dev/Document'), 'the image carries an SPDX SBOM (SEC-18)');
  check(found.includes('https://slsa.dev/provenance/v1'), 'the image carries a SLSA provenance (SEC-18)');

  step('run the image as its roles run');
  // The same build, from the cache of the builder, as an image of the engine: the archive above holds attestations, which a classic
  // image store of the engine cannot load.
  const loaded = `${NAME}:run`;
  docker('buildx', 'build', '--builder', BUILDER, '--load', '--tag', loaded, root);
  check(docker('image', 'inspect', loaded, '--format', '{{.Id}}').trim() !== '', 'the image loads into the engine');
  const user = docker('image', 'inspect', loaded, '--format', '{{.Config.User}}').trim();
  check(user === '1000', `the image runs as user 1000 (it is ${user})`);
  const shell = (() => {
    try {
      docker('run', '--rm', '--entrypoint', '/bin/sh', loaded, '-c', 'true');
      return true;
    } catch {
      return false;
    }
  })();
  check(!shell, 'the runtime image has no shell (SEC-18)');
  const environment = [
    'APP_ENV=production',
    'APP_URL=http://localhost:3000',
    'APP_HOST=0.0.0.0',
    `APP_KEY=${Buffer.alloc(32, 1).toString('base64')}`,
    `AUTH_SECRET=${Buffer.alloc(32, 2).toString('base64')}`,
    'APP_SINGLE_NODE=true',
    'DB_CONNECTION=sqlite',
    'DATABASE_URL=/app/data/app.db',
    'MIGRATE_DATABASE_URL=/app/data/app.db',
    'QUEUE_DRIVER=database',
    'CACHE_DRIVER=file',
    'LOG_LEVEL=warn',
  ].flatMap((line) => ['--env', line]);
  // As the compose file of production runs it: a read only root, no capability, and new volumes for what is written.
  const hardened = ['--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--tmpfs', '/tmp'];
  const volumes = ['--volume', `${NAME}-data:/app/data`, '--volume', `${NAME}-storage:/app/storage`];
  try {
    docker('run', '--rm', ...hardened, ...volumes, ...environment, loaded, 'migrate');
    check(true, 'the migrate role runs on a new volume, as a user that is not root');
    docker(
      'run',
      '--detach',
      '--name',
      NAME,
      '--publish',
      '127.0.0.1::3000',
      ...hardened,
      ...volumes,
      ...environment,
      loaded,
      'web',
    );
    const web = addressOf(NAME);
    await waitFor('The web role', async () => (await fetch(`${web}/health/ready`)).ok);
    check(true, 'the web role answers /health/ready');
    check((await fetch(`${web}/admin/`)).ok, 'the web role serves the built admin');
    check((await fetch(`${web}/api/v1/_meta`)).status === 401, 'the API asks for a sign in');
    docker('stop', '--time', '30', NAME);
    const exit = docker('inspect', NAME, '--format', '{{.State.ExitCode}}').trim();
    check(exit === '0', `the web role stops on SIGTERM with exit code 0 (it is ${exit})`);
  } finally {
    for (const args of [
      ['rm', '--force', NAME],
      ['volume', 'rm', '--force', `${NAME}-data`, `${NAME}-storage`],
      ['image', 'rm', '--force', loaded],
    ]) {
      try {
        docker(...args);
      } catch {
        // Nothing to remove.
      }
    }
  }

  step('scan the image for fixable high and critical vulnerabilities (SEC-19)');
  docker('volume', 'create', 'bk-trivy-cache');
  try {
    const report = docker(
      'run',
      '--rm',
      '--volume',
      `${layout}:/image:ro`,
      '--volume',
      'bk-trivy-cache:/root/.cache',
      TRIVY,
      'image',
      '--input',
      '/image',
      '--scanners',
      'vuln',
      '--severity',
      'HIGH,CRITICAL',
      '--ignore-unfixed',
      '--exit-code',
      '1',
      '--no-progress',
      '--db-repository',
      DATABASE,
      '--timeout',
      '15m',
    );
    check(true, 'Trivy finds no fixable high or critical vulnerability');
    process.stdout.write(
      report
        .split('\n')
        .filter((line) => /Total|Report Summary|debian|node-pkg/.test(line))
        .slice(0, 8)
        .join('\n'),
    );
  } catch (error) {
    throw new Error(`Trivy found vulnerabilities that have a fix, or could not run (SEC-19):\n${error.message}`, {
      cause: error,
    });
  }
}

main()
  .then(() => process.stdout.write('\nThe image acceptance passed.\n'))
  .catch((error) => {
    process.stderr.write(`\n${error.stack ?? error}\n`);
    process.exitCode = 1;
  })
  .finally(() => {
    try {
      docker('buildx', 'rm', '--force', BUILDER);
    } catch {
      // It was not made.
    }
    if (process.env.IMAGE_KEEP === '1') process.stdout.write(`\nKept ${WORK}\n`);
    else rmSync(WORK, { recursive: true, force: true });
  });
