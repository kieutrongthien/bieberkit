<!--
  BieberKit

  @file        docs/releasing.md
  @description Maintainer runbook for releases: the one-time setup of GitHub and npm, the first dry run, cutting a release and the security fast path.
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

# Releasing BieberKit

Design: [ADR 0014](adr/0014-release-pipeline.md). Rules: SEC-13, SEC-15, SEC-16, SEC-21 and section 24.2 of the spec. The workflows are `.github/workflows/ci.yml` and `.github/workflows/release.yml`.

The workflow files are in the repository. The settings below live on GitHub and npm, outside it, so only the maintainer can make them. Do them in this order. Each step ends with a check.

## What runs where

| Job                         | File          | Holds `id-token`? | Purpose                                                                                                  |
| --------------------------- | ------------- | ----------------- | -------------------------------------------------------------------------------------------------------- |
| `check` (Node.js 26 and 24) | `ci.yml`      | no                | `pnpm check`, format, lint, types, build, tests                                                          |
| `packages`                  | `ci.yml`      | no                | API reports match the build, `publint` and `attw --profile esm-only` on every tarball                    |
| `changeset` (pull requests) | `ci.yml`      | no                | An API report that changed needs a changeset                                                             |
| `workflows`                 | `ci.yml`      | no                | `actionlint` and `zizmor`, as containers pinned by digest                                                |
| `services`                  | `ci.yml`      | no                | PostgreSQL 15, MySQL 8.4 and Valkey 8 start and answer, for the integration tests of later phases        |
| `verify`, `build`           | `release.yml` | no                | Tag on `main`, version equals tag, then check, build and pack once, with checksums and the publish order |
| `publish`                   | `release.yml` | **yes**           | Publishes the tarballs. Installs, builds and tests nothing                                               |

`pnpm check` also runs `tools/check-workflows.ts`, which enforces SEC-15, SEC-16 and SEC-21 on every workflow file.

## One-time setup

1. **GitHub organization and repository.** Create the organization (an open item of roadmap M0.2), push the repository, and keep `CODEOWNERS` pointing at the maintainer. Check: the `check`, `packages`, `workflows` and `services` jobs run on the first pull request.
2. **Branch rules on `main`.** Require the CI jobs above, signed commits and pull requests. Check: a direct push to `main` is refused.
3. **Tag ruleset.** A ruleset on `refs/tags/v*` that restricts creation to the maintainer and blocks updates and deletion. Check: another account cannot create `v0.0.1`.
4. **Environment `release`.** Settings, Environments. Required reviewer: the maintainer. Deployment branches and tags: only tags matching `v*`. Leave "prevent self-review" off, since there is one maintainer: the approval is a deliberate pause before publishing, not a second reviewer. Check: a run of `release.yml` stops at the `publish` job and waits.
5. **npm names.** Reserve the `@bieberkit` scope and the names `bieberkit` and `create-bieberkit` (an open item of roadmap M0.2). Check: you can publish under all three.
6. **Create each new package and set its trusted publisher.** Use the [placeholder command](#publishing-placeholders-for-new-packages) to create its npm entry before the first beta. The package settings page should list the GitHub Actions publisher before the release runs.
7. **`private: true`** is removed from the 26 manifests, which also carry `repository`, `homepage` and `bugs` (npm checks `repository.url` against the repository of the provenance statement, so it must be `https://github.com/kieutrongthien/bieberkit`) and ship `LICENSE`, `NOTICE` and `README.md` (`pnpm check:packages` fails when a tarball lacks one). Done for the first beta; a new package starts with the same fields.
8. **Renovate.** Install the Renovate app on the repository. `renovate.json` is already in place. Check: it opens a "Configure" or dependency dashboard issue.
9. **Repository setting (optional).** In Actions settings, require that actions are pinned to a full commit SHA. The workflows already comply (SEC-13).

## Publishing placeholders for new packages

Run `pnpm publish:placeholders` to preview which public workspace packages need an npm entry. Pass package names to limit the preview, for example `pnpm publish:placeholders @bieberkit/plugin-pages`. The command skips names already on npm, so it can be rerun after a partial publish. It retries transient registry checks twice, continues checking later names, and exits with a list of any names it could not verify.

Log in with `pnpm login --registry https://registry.npmjs.org/` using a maintainer account with permission to publish the selected names. Run `pnpm publish:placeholders --publish` to publish all missing names, or add the names to publish that subset. Complete any interactive 2FA challenge from pnpm. Each new package gets `0.0.1` under the `placeholder` dist-tag with a README and the license files.

On each new package's npm settings page, add a [trusted publisher](https://docs.npmjs.com/trusted-publishers/) for GitHub Actions. Use `kieutrongthien` as the owner, `bieberkit` as the repository, `release.yml` as the workflow and `release` as the environment. Allow direct publishing for the release workflow. Complete its first successful publish within two days of configuring the publisher. Check the `placeholder` and `beta` dist-tags after the workflow runs, then deprecate `0.0.1`.

## The first dry run

Do this before the first real release, and tick "Dry-run release publishes a throwaway package end to end" in roadmap M0.3 only after it works.

1. Create a throwaway repository under the same organization with a copy of `release.yml` and one package, for example `@bieberkit/dry-run` version `0.0.1`. A throwaway package keeps a failed first attempt away from the real names.
2. Configure a trusted publisher for it as in step 6 above, pointing at the throwaway repository.
3. Push the tag `v0.0.1`, approve the `release` environment, and watch `publish`.
4. Check that: the run used OIDC and no token, the npm page shows the provenance statement, `npm audit signatures` passes for it, a second run of the job publishes nothing, and a tag created by someone else is refused by the ruleset.
5. Deprecate or unpublish the throwaway package. Registry rules limit unpublishing, so deprecate if it is too late.

## Beta releases (0.x)

Until 1.0.0 (roadmap M3.5) every package is released as `0.<minor>.0`, and the whole set shares that one number.

- **The version has no suffix.** `0.1.0`, `0.2.0` and so on. The resolver of plugins accepts `major.minor.patch` only (PLG-08), so a `-beta.1` suffix is not used.
- **The npm tag is `beta`.** `release.yml` publishes every `0.x` version with `--tag beta` and `1.0.0` or later with `latest`. A request without a tag does not get a beta. Install with `pnpm add @bieberkit/core@beta` or `pnpm create bieberkit@beta`.
- **The git tag may say it.** `v0.1.0` and `v0.1.0-beta` both publish version `0.1.0` under `beta`. A suffix names the npm tag and overrides the rule above: `v1.1.0-next` publishes `1.1.0` under `next`. The suffix is one lower case word that starts with a letter (`beta`, `next`, `rc1`). `v0.1.0-beta.1`, `v0.1.0-Beta` and a tag without the leading `v` are refused, and the number in the tag must be the version of the root `package.json`. The `v` is not optional, because the ruleset guards `v*`. The suffix is not part of the npm version.
- **A minor version may break.** Use `minor` in a changeset for a breaking change and `patch` for a fix. The caret range of `0.1.0` stays inside `0.1.x`.
- **After the first publish of a package**, run `npm dist-tag ls <name>` and check what `latest` points at. If the registry set it to the beta, move it as the maintainer decides. This is the one thing about the first publish that has not been seen yet.
- **A project made from a fresh release waits.** The generated `pnpm-workspace.yaml` has `minimumReleaseAge: 10080` (SEC-11), so a version younger than 7 days cannot be installed. `pnpm create bieberkit` works for a beta only seven days after its publication. The setting is not relaxed for first-party packages without a decision of the maintainer.
- **Changelogs.** Keep the Changesets changelog generator enabled (spec section 24.2). `pnpm changeset version` writes `CHANGELOG.md` for every package. Normalize the generated files before checking them: put the canonical Apache header at the top with the package-relative `@file`, a release-history description and `@generated pnpm changeset version (license header normalized)`; remove license comments copied from changeset summaries without removing release entries. On later runs, Changesets inserts new entries after the first line, so restore those entries outside the leading comment and rebuild the canonical header. Run `pnpm check:headers` afterward; changelogs are not exempt from HDR-01.

## Cutting a release

1. Apply `pnpm changeset version`, normalize changelog headers as above, and set the private root `package.json` to the same version: Changesets does not version that private package, but the tag verifier reads it. Update the README and release notes, run `pnpm install --lockfile-only` and the release checks, then merge the versioning pull request. All `@bieberkit/*`, `bieberkit` and `create-bieberkit` share one version (section 24.2).
2. Create the tag on `main`, in one of two ways. For the prepared 0.5.0 beta, use `v0.5.0-beta` (the examples below use the same version; see [0.5.0](releases/0.5.0-beta.md), which also says what to do about 0.4.0 and 0.4.1). On GitHub: Releases, Draft a new release, type `v0.5.0-beta` in "Choose a tag", choose "Create new tag on publish", target `main`, and publish (tick "pre-release" for a beta). From a terminal: `git tag -s v0.5.0-beta -m "v0.5.0-beta"` and `git push origin v0.5.0-beta`. The number must be the version of the root `package.json`. A tag made on GitHub is not signed with your key, and the workflow does not need it to be. Create it only on a commit of `main` whose `ci.yml` run is green: the release runs `check`, `build` and `check:packages` and no longer repeats the tests, so a red or unfinished CI run is not caught again.
3. Open the `Release` run and approve the `release` environment when `verify` and `build` are green.
4. After `publish`, check one package on npmjs.com for the provenance statement and the right version.

If the job fails halfway, run it again. It publishes in layer order and skips every version that already exists, so the release finishes without double publishing. `SHA256SUMS` is checked first, so a changed tarball stops the run.

## Security fast path (AUTH-08, SITE-06, SEC-11)

Better Auth and TanStack Start have shipped security fixes within days of a release, and `pnpm` refuses a version younger than seven days (`minimumReleaseAge`).

1. Renovate opens a pull request labelled `security` or `watched` at once.
2. Add the exact fixed version to `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`, for example `better-auth@1.7.28`. That file is protected (SEC-14) and Renovate cannot edit it, so the maintainer does it by hand.
3. Run `pnpm install`, check the diff of the lockfile, and merge once CI is green.
4. After seven days remove the exclusion in a follow-up pull request. Never lower `minimumReleaseAge` and never add a blanket exclusion.

## Updating the linter images

`actionlint` and `zizmor` run in CI as containers pinned by digest, so no third-party action is added to `ci.yml`. Renovate does not see the digests inside `run:` steps. Update them by hand every quarter, or when a linter releases a rule you need:

1. Pull the new image and read its digest: `docker pull rhysd/actionlint:latest`, then `docker inspect --format '{{index .RepoDigests 0}}' rhysd/actionlint:latest`. The same for `ghcr.io/zizmorcore/zizmor`.
2. Put the digest and the version in the comment above the step in `ci.yml`.
3. Run both linters on `.github/workflows/` (as the `workflows` job does) and fix what they report.

## Troubleshooting

| Symptom                                 | Cause                                                                                                                         |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `EPRIVATE` on publish                   | A package still has `private: true` (setup step 7)                                                                            |
| `ENEEDAUTH` or an OIDC error on publish | `NODE_AUTH_TOKEN` is set, or `setup-node` got a `registry-url`. Both override the OIDC exchange. `check-workflows` flags them |
| 404 or "not found" on the OIDC exchange | The trusted publisher of that package does not match the repository, `release.yml` or the environment name (setup step 6)     |
| `publish` is skipped                    | `build` failed, or the environment `release` waits for approval                                                               |
| `check:api` fails in CI                 | The built output differs from `packages/*/api`. Run `pnpm build` and `pnpm api:update`, commit the reports, add a changeset   |
| `changeset` job fails                   | An existing API report changed and no file was added to `.changeset/`. Run `pnpm changeset`                                   |

## Not yet proven

The workflows were checked with `actionlint`, `zizmor`, `tools/check-workflows.ts`, the same commands on Node.js 24.12 and 26, and the publish script against a local registry. They have not run on GitHub, so the OIDC exchange, the provenance statement, the ruleset, the environment approval and Renovate's behavior are unproven until the dry run above.
