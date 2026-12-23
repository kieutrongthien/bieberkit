<!--
  BieberKit

  @file        skills/bieberkit-upgrade/references/checklist.md
  @description Checklist for upgrading a project to a newer release, with what the command does and how to go back.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# The upgrade checklist

What the command does and does not do, then a list to tick before, during and after an upgrade, in production and on the way back.

## What `bieberkit upgrade` does

1. Reads `package.json` of the root, `apps/*` and `packages/*`.
2. Finds the version of the project: the pin of `bieberkit`, or else the lowest `@bieberkit/*` pin. None is `BK_UPGRADE_NO_FRAMEWORK`.
3. Sets each pinned `bieberkit` and `@bieberkit/*` dependency to the target (the version of the installed CLI, or `--to`).
4. Runs the codemods whose version is above yours and at most the target, in order, each answering the files it changed. None is a failure.
5. Runs `pnpm install` at the root (`--no-install` skips it).
6. If a codemod or pnpm fails, puts the manifests back. A file that an earlier codemod changed is for `git status` to show.

It reads files only. It does not load the project (the project may use an API that the new version changed) and it does not open the database or write a migration.

## Before

- [ ] `git status` is clean; you are on a branch, not `main`.
- [ ] A backup of the database exists and `bieberkit backup:verify` restores it.
- [ ] The tests pass now (`bieberkit test`), and `bieberkit check` is clean. An upgrade on a red project hides which change broke what.
- [ ] You read the notes of every release between yours and the target.
- [ ] Plugins you wrote: do their `core` ranges allow the target?

## During

- [ ] `bieberkit upgrade --dry-run`: read the list.
- [ ] `bieberkit upgrade`.
- [ ] `git diff`: the manifests, the lockfile, and the files the codemods changed.

## After

- [ ] `bieberkit env:check`: a new release may add required keys; `bieberkit env:example --write` updates `.env.example`.
- [ ] `bieberkit migrate --status`: the steps of the plugins (`bk_*` tables) run with `bieberkit migrate`, before your files.
- [ ] `bieberkit migrate:make upgrade-<version>`: when an entity changed, in your code or in a plugin (a new column, a new table).
- [ ] Read the file. A destructive finding is expand and contract across releases (`bieberkit-migrations`).
- [ ] `bieberkit generate`: `.bieberkit/` and `packages/client` change when the API does. Commit `packages/client`.
- [ ] `bieberkit check`, `bieberkit test`, `pnpm build`.
- [ ] Deprecation warnings in the logs and the console: fix each before the next major.
- [ ] Registry blocks you copied: `bieberkit add <app>/<name> --dry-run` shows what the block looks like now. Merge by hand what you want.

## Production

1. Deploy the `migrate` role first (`bieberkit migrate` with `MIGRATE_DATABASE_URL`): the steps, then your files, under a lock.
2. Then the web, worker and scheduler roles of the new release, one at a time (rolling). The old and the new release run together for a while: that is why a schema change is expand first.
3. A `contract` step of a plugin waits for the next deploy (`PLG_CONTRACT_SAME_DEPLOY`): that is expected.

## Going back

- Before the deploy: `git checkout` the branch you left, `pnpm install`. Nothing else changed.
- After the deploy, no migration ran: deploy the old image.
- After a migration ran: the expand steps are compatible with the old release, so deploy the old image. Do not roll back a migration in production (`bieberkit migrate --rollback` is a repair, and the first migration has no `down`). Restore the backup only for a destructive change that was allowed.

## What never to do

Relax `minimumReleaseAge`, add to `allowBuilds`, hand-edit the lockfile, or edit `node_modules`. If an install fails because a release is too new, wait or report it.
