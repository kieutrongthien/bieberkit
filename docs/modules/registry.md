<!--
  BieberKit

  @file        docs/modules/registry.md
  @description Design of the registry of copy-in blocks and of bieberkit add for a block: the layout, the descriptor, the install and the undo (REG-01 to REG-08, UI-09, SITE-08).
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

# Registry

- Package: `bieberkit` (`packages/cli`, the reader and the command) and `registry/` (the blocks)
- Layer: tools
- Spec sections: 16.8 (REG-01 to REG-08), 16.1 (UI-09), 16.2 (SITE-08), 23.7, 5.2
- Decision: ADR 0067
- Status: Done in M2.6

## Purpose

A project copies code in and owns it: a dashboard block, an approval tab, an import page, the shadcn/ui components of the site, a module. The registry holds that code and `bieberkit add <app>/<name>` installs it. It is not a way to share plugins (a plugin is a package, PLG-05), and it is not an updater: a copied file is the project's.

## Layout

```text
registry/
├── blocks/<app>/<name>.json     descriptors
├── admin/src/...                installs into apps/admin/src
├── site/src/...                 installs into apps/site/src
├── server/src/...               installs into apps/server/src
├── tests/                       tests of the blocks
└── package.json  */tsconfig.json
```

`registry/` is a private workspace (`bieberkit-registry`) whose only job is to type-check the blocks against the packages of the repository, with the tsconfig that a generated project has for each app, and to give the tests the libraries they import. The build of the CLI copies `blocks/` and the three `src/` folders into `dist/registry` (REG-02); nothing else leaves the repository.

## The descriptor

```json
{
  "title": "Button",
  "description": "The shadcn/ui button on Base UI ...",
  "files": ["src/components/ui/button.tsx"],
  "dependencies": { "@base-ui/react": "1.9.0", "class-variance-authority": "0.7.1" },
  "registryDependencies": ["site/ui-theme", "site/ui-utils"],
  "plugins": [],
  "wiring": []
}
```

- `files` are paths under `src/` of the app, with no `..`, no `\` and no repeats, and each must exist in the registry. An unknown key, a version that is a range or a tag, an app that is not `admin`, `site` or `server`, and a block that needs itself are `BK_REGISTRY_INVALID` (REG-01).
- `dependencies` are what the app needs besides what a project made by `create` has (React, Ant Design, the framework packages). Each is an exact version that is older than the `minimumReleaseAge` of the project (SEC-11); an ADR line gives the reason, the maintainer and the license (P9).
- `plugins` are plugins that the config must list (REG-06). `wiring` is what the person does by hand, one sentence for each step (REG-07).

## Behavior

1. **`bieberkit add <app>/<name>`** reads the block and the blocks it needs (`registryDependencies`, the needed first, each once, REG-07), checks that the project has each app and lists each plugin (`BK_ADD_APP_MISSING`, `BK_ADD_REQUIRES_PLUGIN`, REG-06), and works out every file before it writes one.
2. **A file** that is not there is written, one with the same bytes is kept, and one with other content stops the run with `BK_ADD_FILE_EXISTS` and the list of the files, with nothing written (REG-04). `--overwrite` replaces them; the old content is kept in memory until the run ends, so that a failure puts it back.
3. **Dependencies** that the app does not declare are added with `pnpm add --save-exact name@version ...` in `apps/<app>`, one call for each app. A pnpm that fails is `BK_PNPM_FAILED`, the files that the run wrote are removed, the files it replaced are as they were, and the folders that it made are taken out when they are empty (REG-05).
4. **`--dry-run`** says what would be written, kept and added, and does none of it. **`--list`** prints each block with its description and needs no project.
5. **A name** with a slash that does not begin with `@` is a block, and any other is a plugin, so `add` has one grammar (REG-03). Nothing is fetched: a block comes from the installed `bieberkit` (REG-02).
6. **The answer** (`--json`) has `block`, `installed`, `written`, `kept`, `dependencies` by app, `wiring` and `dryRun`.

## The blocks of M2.6

| Block                                               | Installs                                                                                                                                                                                                                                                   | Needs                                                                                                     |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `server/approvals`                                  | `modules/approvals`: the entity `approvals.ApprovalRequest` (table `approvals_requests`, route `/api/v1/approvals/requests`) with the moves approve, reject (a reason of 3 to 500 characters) and withdraw, and a state that the totals route can group by | none; make the migration, give the permissions `approvals.request.read`, `.create` and `.decide` to roles |
| `admin/dashboard-counts`                            | A block of the home page (slot 7): one tile for each entry of `tiles.ts`, from `GET <entity>/aggregate?count=true&groupBy=<field>` (API-15)                                                                                                                | An entity with an aggregatable field; the default tile is the one of `server/approvals`                   |
| `admin/approval-panel`                              | A tab of a record (slot 5): the state, a button for each move the person may make, a dialog that asks for the text that a move requires                                                                                                                    | An entity with `f.state`                                                                                  |
| `admin/import-page`                                 | A page (slot 2) listing the entities that the person may create, each with the import wizard of the admin                                                                                                                                                  | none                                                                                                      |
| `site/ui-theme`                                     | `src/styles/ui.css`: Tailwind CSS 4 and the variables of the components                                                                                                                                                                                    | `tailwindcss`, `@tailwindcss/vite`                                                                        |
| `site/ui-utils`, `ui-button`, `ui-card`, `ui-input` | `cn()` and the components on Base UI                                                                                                                                                                                                                       | `clsx`, `tailwind-merge`, `@base-ui/react`, `class-variance-authority`                                    |

The texts of the admin blocks are in `messages.ts` (en, vi, zh, the same keys, a test holds it) with the keys `app.<block>.*`, because a project's own screens are the admin part named `app` (UI-34).

## Errors

| Code                                         | Exit | Fix                                                                     |
| -------------------------------------------- | ---- | ----------------------------------------------------------------------- |
| `BK_ADD_UNKNOWN_BLOCK`                       | 1    | The message lists the blocks                                            |
| `BK_ADD_FILE_EXISTS`                         | 1    | Keep your copy, or `--overwrite` after reading the file of the registry |
| `BK_ADD_APP_MISSING`                         | 1    | Make the project with the app, or add it by hand                        |
| `BK_ADD_REQUIRES_PLUGIN`                     | 1    | `bieberkit add <plugin>`                                                |
| `BK_PNPM_FAILED`                             | 1    | Run pnpm by hand; the supply chain settings are not relaxed             |
| `BK_REGISTRY_INVALID`, `BK_REGISTRY_MISSING` | 1    | A defect of the installation: report it                                 |
| `BK_USAGE_ADD_NAME`                          | 2    | Name a plugin or a block, or `--list`                                   |

## Tests

`packages/cli/src/registry.test.ts`: the descriptor (each refusal), the order of install, a cycle, and the real registry (each block complete, each file with its header, each import declared or provided, no file without a block). `packages/cli/src/add-block.test.ts`: the files as they are, kept and conflicting files, `--overwrite`, the undo, the apps and plugins, the dependencies once for each app, `--dry-run`, `--list`, and every block of the registry installed into a project. `registry/tests/approvals.test.ts` runs the module in a test app (states, rights, the totals route), and `registry/tests/blocks.test.tsx` the logic and the drawing of the other blocks. `pnpm --filter bieberkit-registry typecheck` type-checks the three apps.

## Not done

- A browser test of the blocks inside a built admin and a built site: it waits for the acceptance job of M2.2 in CI, which is a change of `.github/workflows/`.
- A scaffold of the site with Tailwind from the start: the site of `create` still draws with its own CSS, and `site/ui-theme` is how a project moves to Tailwind (SITE-08).
- A fix of a block does not reach the projects that copied it: the changelog names the block (ADR 0067).
