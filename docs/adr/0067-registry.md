<!--
  BieberKit

  @file        docs/adr/0067-registry.md
  @description Decision on the registry: copy-in blocks for the admin, the public site and the server, bundled with the CLI and installed by bieberkit add as owned source (UI-09, SITE-08, section 23.7).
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

# 0067. The registry: copy-in blocks, bundled with the CLI

- Status: Accepted
- Date: 2026-12-21
- Deciders: Bieber Kieu
- Requirements: UI-09, SITE-08, REG-01 to REG-08, section 4.2, section 23.7, SEC-11, P1, P9

## Context

The spec says reusable blocks (dashboards, approval forms, import wizards), the shadcn/ui components of the site and the module recipes are installed from a registry "as editable source" (UI-09, SITE-08, section 4.2), and that files copied from it keep the BieberKit header (section 23.7). M2.6 asks for `registry/` with content and for `bieberkit add` to install it. Today `registry/` holds a README, and `bieberkit add <plugin>` installs only plugins.

What the code gives us:

- `bieberkit add` runs `pnpm add` in the apps, edits the config, and undoes the attempt when the graph does not resolve (C6). Plugin names are `@scope/name` or `name`, never `kind/name`.
- A project's own admin screens are in `apps/admin/src` and are declared in `apps/admin/src/part.ts` (UI-04, UI-35). The modules of `apps/server/src/modules/<name>/module.ts` are found by the server on boot, so a copied module needs no registration.
- The site has no Tailwind or shadcn/ui yet (`siteStyles` is plain CSS). SITE-08 asks for both, on Base UI.
- `minimumReleaseAge` makes a version installable only 7 days after publication (SEC-11), and `bieberkit add` never relaxes it.

## Options

| Option                                                                  | For                                                                                                                       | Against                                                                                                                                                     |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. `registry/` is bundled in the `bieberkit` package and read from disk | Offline, the blocks match the CLI version (like the bundled docs of M3.3), nothing to host or secure, one tarball to scan | A new block needs a release of the CLI                                                                                                                      |
| B. A hosted registry (JSON over HTTPS, like shadcn/ui)                  | Blocks ship between releases                                                                                              | A server to run, a fetch of code from the network that a project then compiles (a supply-chain surface that SEC-11 and SEC-16 work against), no offline use |
| C. Blocks as npm packages that `add` installs and unpacks               | Reuses npm provenance                                                                                                     | Two ways to install the same thing (P1), and a package per block                                                                                            |
| D. Do nothing                                                           | No code                                                                                                                   | UI-09, SITE-08 and §23.7 stay unmet; every project copies code by hand                                                                                      |

## Decision

Option A.

1. **Layout.** `registry/<app>/...` mirrors the app it installs into, where `<app>` is `admin`, `site` or `server` (`apps/<app>/`). A file lies in `registry/` at the path it will have in the project, so its relative imports hold in both places and the whole registry is type-checked in the repository as one project. `registry/blocks/<app>/<name>.json` describes a block: `title`, `description`, `files` (paths in the app), `dependencies` (exact versions, added to the app), `registryDependencies` (other blocks, installed first), `plugins` (that the config must list) and `wiring` (what the person does by hand, shown after the install).
2. **Names.** A block is `<app>/<name>` (`admin/import-page`). A plugin name has no `/` unless it begins with `@`, so `bieberkit add` tells the two apart by their shape, and there is one verb (P1). `bieberkit add --list` prints the blocks.
3. **Install.** The files are copied byte for byte, so the BieberKit header stays (section 23.7). A file that exists with the same content is skipped, and one with other content stops the command (`BK_ADD_FILE_EXISTS`) until `--overwrite` is given. Dependencies are added with `pnpm add <name>@<exact>` in the app, never with a relaxed supply-chain setting. When pnpm fails, the files that this run wrote are removed again. `--dry-run` writes nothing and says what would be done. A missing plugin is `BK_ADD_REQUIRES_PLUGIN`, a missing app is `BK_ADD_APP_MISSING`, and an unknown block is `BK_ADD_UNKNOWN_BLOCK`.
4. **Ownership.** After the install the files are the project's. A person who changes one adds a `@modified-by` line below the header. `bieberkit upgrade` never touches them.
5. **Packaging.** The build of the CLI copies `registry/` next to `dist/`, and `files` of its manifest lists it. Run from the sources of the repository, the CLI reads `registry/` at the root.
6. **Content of M2.6.** `admin/dashboard-counts` (a block of the home page that counts records by a field, from the aggregate route, API-15), `admin/import-page` (a page of the admin that imports one kind of data with the wizard of the admin, UI-09), `admin/approval-panel` (the tab of a record that approves or rejects it with a reason, through the transitions of MOD-06), `server/approvals` (the module recipe that the panel works with), and the site components `site/ui-utils`, `site/ui-button`, `site/ui-card`, `site/ui-input`, which are shadcn/ui on Base UI with Tailwind CSS 4 (SITE-08).

## Evidence

Versions, licenses and dates read from the npm registry on 2026-12-21. Each is older than 7 days.

| Package                            | Version                                            | Reason                                                       | Maintainer                                  | License    |
| ---------------------------------- | -------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------- | ---------- |
| `@base-ui/react`                   | 1.9.0 (published 2026-10-09; 1.10.0 is 3 days old) | The headless components that shadcn/ui is built on (SITE-08) | MUI (oliviertassinari, mnajdova and others) | MIT        |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5 (2026-12-09)                                 | The styling of the site (SITE-08)                            | Tailwind Labs                               | MIT        |
| `class-variance-authority`         | 0.7.1 (2024-11-26)                                 | The variants of a component                                  | joe-bell                                    | Apache-2.0 |
| `clsx`                             | 2.1.1                                              | Joins class names                                            | lukeed                                      | MIT        |
| `tailwind-merge`                   | 3.7.3 (2026-12-02)                                 | Merges Tailwind classes without a conflict                   | dcastil                                     | MIT        |

`@base-ui/react` brings `@base-ui/utils` 0.5.0, `@floating-ui/react-dom` 2.1.9, `@floating-ui/utils` 0.2.12 and `reselect` 5.3.0, all MIT (read from the lockfile of 2026-12-21).

These are dependencies of a **project that installs a site block**, never of a framework package, so the framework gains no runtime dependency (P9). They are also dev dependencies of the private workspace `registry/`, which only type-checks and tests the blocks.

## Consequences

- Easier: a project gets a dashboard, an import page, an approval flow or its site components with one command, offline, and owns the code. The blocks are type-checked and tested with the framework, so they cannot drift from the packages they import.
- Harder: a fix of a block does not reach the projects that copied it. The changelog names the block, and a person copies it again with `--overwrite` after reading the diff.
- Ruled out: a hosted registry, blocks as packages, a three-way merge of a changed block, and wiring the project file `part.ts` by editing it (the block says what to add).

## Spec changes

- §16.8 Registry (new): REG-01 to REG-08. §4.1 and §5.2: the line of `bieberkit add`. §23.7 is unchanged. Changelog line.

## Follow-ups

- Site themes that are registry items (SITE-14) can use the same layout.
- A browser test of the blocks in a built admin, when the acceptance job of M2.2 runs in CI.
