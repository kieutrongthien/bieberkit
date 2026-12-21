/**
 * BieberKit
 *
 * @file        tools/release-workflow.test.ts
 * @description Runs the shell of release.yml that decides what may be published: the tag check of the verify job and the checksum check of the publish job (SEC-15, SEC-21, ADR 0014).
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

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parse } from 'yaml';

type Step = { name?: string; run?: string; id?: string };
type Job = { steps: Step[]; outputs?: Record<string, string> };

function workflowOf(text: string): { jobs: Record<string, Job> } {
  const parsed: unknown = parse(text);
  if (typeof parsed !== 'object' || parsed === null || !('jobs' in parsed)) throw new Error('release.yml has no jobs.');
  // The shape of the file is the one that this test reads below, and a step that is not there fails the test with its name.
  return { jobs: Object(parsed.jobs) };
}

const workflow = workflowOf(
  readFileSync(join(import.meta.dirname, '..', '.github', 'workflows', 'release.yml'), 'utf8'),
);

/** The script of the step of a job whose script contains `part`, so that a renamed step still counts. */
function scriptOf(job: string, part: string): string {
  const step = workflow.jobs[job]?.steps.find((one) => one.run?.includes(part));
  if (step?.run === undefined) throw new Error(`No step of ${job} runs ${part}.`);
  return step.run;
}

let dir = '';
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'bk-release-'));
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

function bash(script: string, env: Record<string, string>): number | null {
  return spawnSync('bash', ['-e', '-c', script], { cwd: dir, env: { PATH: process.env['PATH'] ?? '', ...env } }).status;
}

/** The shell of the verify job without its first line, which asks git whether the commit is on main: the rest reads the version and judges the tag. */
const judge = (): string =>
  scriptOf('verify', 'merge-base')
    .split('\n')
    .filter((line) => !line.includes('merge-base'))
    .join('\n');

const accepts = (tag: string): boolean => {
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ version: '0.6.1' }));
  return bash(judge(), { TAG: tag }) === 0;
};

describe('SEC-15 the tag of a release', () => {
  it('SEC-15 accepts the version, and the version with a one word suffix that names an npm tag', () => {
    expect(accepts('v0.6.1')).toBe(true);
    expect(accepts('v0.6.1-beta')).toBe(true);
    expect(accepts('v0.6.1-rc1')).toBe(true);
  });

  it('SEC-15 refuses a tag that is not the version, or whose suffix is not a plain word', () => {
    expect(accepts('v0.6.2')).toBe(false);
    expect(accepts('v0.6.1-Beta')).toBe(false);
    expect(accepts('v0.6.1-be.ta')).toBe(false);
    expect(accepts('v0.6.1-')).toBe(false);
  });

  it('SEC-15 refuses the suffix latest, which would give a 0.x version the tag of a stable release', () => {
    expect(accepts('v0.6.1-latest')).toBe(false);
  });
});

describe('SEC-21 the checksums that the publish job checks', () => {
  it('SEC-21 the build job hands the hash of SHA256SUMS to the publish job as an output', () => {
    expect(workflow.jobs['build']?.outputs?.['sums']).toBe('${{ steps.pack.outputs.sums }}');
    expect(workflow.jobs['build']?.steps.some((step) => step.id === 'pack')).toBe(true);
    expect(scriptOf('publish', 'SHA256SUMS')).toContain('"$SUMS"');
  });

  it('SEC-21 the check passes for the file that was hashed, and fails when the file and its list were both changed', () => {
    writeFileSync(join(dir, 'a.tgz'), 'one');
    const sums = spawnSync('sha256sum', ['a.tgz'], { cwd: dir, encoding: 'utf8' }).stdout;
    writeFileSync(join(dir, 'SHA256SUMS'), sums);
    const hash = spawnSync('sha256sum', ['SHA256SUMS'], { cwd: dir, encoding: 'utf8' }).stdout.split(' ')[0] ?? '';
    // Only the lines of the script that check the list: the later lines publish.
    const check = scriptOf('publish', 'SHA256SUMS')
      .split('\n')
      .filter((line) => line.includes('"$SUMS"'))
      .join('\n');
    expect(bash(check, { SUMS: hash })).toBe(0);
    // An attacker who changes a tarball changes its line in SHA256SUMS too, so only the hash that the build job holds can tell.
    writeFileSync(join(dir, 'a.tgz'), 'two');
    const forged = spawnSync('sha256sum', ['a.tgz'], { cwd: dir, encoding: 'utf8' }).stdout;
    writeFileSync(join(dir, 'SHA256SUMS'), forged);
    expect(bash('sha256sum --check SHA256SUMS', {})).toBe(0);
    expect(bash(check, { SUMS: hash })).not.toBe(0);
  });
});
