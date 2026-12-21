/**
 * BieberKit
 *
 * @file        packages/cli/src/commands/upgrade.ts
 * @description The upgrade command: moves every @bieberkit package of a project to one version, runs the codemods of the releases in between and installs.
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

import type { Command } from '../command.ts';
import { CliError, usageError } from '../errors.ts';
import { realSpawn, supervise } from '../processes.ts';
import type { Spawn } from '../processes.ts';
import { findProjectRoot } from '../project.ts';
import { CODEMODS, isVersion, planUpgrade } from '../upgrade.ts';
import type { Codemod } from '../upgrade.ts';

export interface UpgradeDeps {
  readonly spawn?: Spawn;
  /** The version of the framework that this installation is. */
  readonly current: string;
  /** A test gives its own. */
  readonly codemods?: readonly Codemod[];
}

/** The upgrade does not open the database (UPG-03). */
const NEXT = 'bieberkit migrate --status';

interface Ran {
  readonly id: string;
  readonly version: string;
  readonly describe: string;
  readonly files: readonly string[];
}

/** `bieberkit upgrade` (P11, section 24.2): one number moves for the whole project, and each breaking change brings its codemod. */
export function upgradeCommand(deps: UpgradeDeps): Command {
  const spawn = deps.spawn ?? realSpawn;
  return {
    name: 'upgrade',
    summary:
      'Move every @bieberkit package of the project to one version, and run the codemods of the releases in between.',
    flags: [
      {
        name: 'to',
        type: 'string',
        description: `The version to move to. Default: ${deps.current}, the one of this installation.`,
      },
      { name: 'dry-run', type: 'boolean', description: 'Say what would change, and write nothing.' },
      { name: 'no-install', type: 'boolean', description: 'Do not run pnpm install after the change.' },
    ],
    async run(context) {
      const flag = context.args.flags['to'];
      const to = typeof flag === 'string' ? flag : deps.current;
      if (!isVersion(to)) {
        throw usageError(
          'BK_USAGE_UPGRADE_VERSION',
          `"${to}" is not a version.`,
          'Give one such as 0.7.0 or 0.7.0-beta.1 with --to.',
        );
      }
      const root = findProjectRoot(context.cwd);
      if (root === undefined) {
        throw new CliError(`There is no bieberkit.config.ts in ${context.cwd} or above it.`, {
          code: 'BK_PROJECT_NOT_FOUND',
          fix: 'Run the command in a BieberKit project, or pass --cwd <dir>.',
        });
      }
      const plan = planUpgrade(root, to, deps.codemods ?? CODEMODS);
      const dryRun = context.args.flags['dry-run'] === true;
      const ran: Ran[] = plan.codemods.map(({ id, version, describe }) => ({ id, version, describe, files: [] }));
      if (!dryRun && (plan.files.length > 0 || plan.codemods.length > 0)) {
        const restore = plan.apply();
        try {
          for (const [index, codemod] of plan.codemods.entries()) {
            context.log(`Codemod ${codemod.id}: ${codemod.describe}`);
            try {
              ran[index] = { ...ran[index]!, files: codemod.run(root) };
            } catch (error) {
              throw new CliError(
                `The codemod ${codemod.id} failed: ${error instanceof Error ? error.message : String(error)}`,
                {
                  code: 'BK_UPGRADE_CODEMOD',
                  fix: 'The manifests are as they were, and git status lists what an earlier codemod changed. Make the change that this codemod describes by hand, and report the failure.',
                },
              );
            }
          }
          if (context.args.flags['no-install'] !== true) {
            const code = await supervise(spawn('pnpm', ['install'], { cwd: root }));
            if (code !== 0) {
              throw new CliError(`pnpm install failed (${code}).`, {
                code: 'BK_PNPM_FAILED',
                fix: 'The manifests are as they were. Run pnpm install by hand and read its message. The supply chain settings (minimumReleaseAge, strictDepBuilds) are never relaxed to make an install pass.',
              });
            }
          }
        } catch (error) {
          restore();
          throw error;
        }
      }
      const unchanged = plan.files.length === 0 && plan.codemods.length === 0;
      return {
        data: { from: plan.from, to: plan.to, dryRun, files: plan.files, codemods: ran, next: NEXT },
        text: unchanged
          ? `The project is on ${plan.to} already.`
          : [
              `${dryRun ? 'Would move' : 'Moved'} the project from ${plan.from} to ${plan.to}.`,
              ...plan.files.map((file) => `  ${file}`),
              ...ran.map((codemod) => `  codemod ${codemod.id} (${codemod.version}): ${codemod.describe}`),
              ...(dryRun ? [] : [`Next: ${NEXT} (UPG-03), after a backup.`]),
            ].join('\n'),
      };
    },
  };
}
