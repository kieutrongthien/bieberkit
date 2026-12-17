<!--
  BieberKit

  @file        docs/adr/0058-hardened-server-image.md
  @description Decision to run the server image on the hardened Node image, and to gate it with an SBOM, a provenance attestation and Trivy.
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

# 0058. The hardened server image, its attestations and the Trivy gate

- Status: Proposed
- Date: 2026-12-17
- Deciders: Bieber Kieu
- Requirements: SEC-18, SEC-19, DEP-03, DEP-04, S-04

## Context

ADR 0026 left the server image on `node:26-slim` because `dhi.io` answered 401 without a login, and left the SBOM, the provenance and the Trivy gate to the CI, which waited for the maintainer. Three things changed. `dhi.io/node:26` can be pulled without a login (the site image of §19.7 already runs on it). `@bieberkit/*` is on npm (0.6.1), so the image can be built to the end, which nothing had done. And the maintainer asked for the gates, which are a change of `.github/workflows/`.

The first build to the end found two faults of the generated files, both older than this ADR: a new project has no `migrations/` folder, so `cp -r migrations/.` failed the build; and the SQLite compose file indented its data volume too deep, so Compose read `storage:/app/storage - data:/app/data` as one volume. Neither is a design question; both are fixed with tests (DEP-01, S-04).

## Options

| Option                                                              | For                                                                                         | Against                                                                                           |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| A. Keep `node:26-slim` as the runtime and add the gates             | No change to the Dockerfile                                                                 | SEC-18 asks for a hardened image; a shell and a package manager stay in the image that runs       |
| B. Build on `node:26-slim`, run on `dhi.io/node:26`, both by digest | The runtime has no shell and runs as 1000; the site and the server share one digest to move | The runtime stage cannot run a `RUN`, so its folders are made in the build stage                  |
| C. Build and run on `dhi.io/node:26-dev` and `dhi.io/node:26`       | One vendor for both stages                                                                  | The `-dev` image is a second digest to track and gives nothing that the slim build stage does not |
| D. Gate with a Trivy action instead of a container                  | Fewer lines                                                                                 | A third-party action, against the choice of ADR 0014; the linters of the CI are containers        |

## Decision

Option B. The server Dockerfile builds on `node:26-slim` and runs on `dhi.io/node:26`, each pinned by digest. The folders of the volumes (`storage`, `data`) are made in the build stage and copied with `--chown=1000:1000`, and the stage ends with `USER 1000`. The site and the server read the digest from one constant (`IMAGES.nodeRuntime`).

BuildKit makes the SBOM (SPDX) and the provenance (SLSA v1, `mode=max`) when the build is asked for them, with `--sbom=true --provenance=mode=max`. They go into the image, not into the compose files, because the classic image store of an older engine refuses attestations and `docker compose up --build` would fail there. `docs/modules/deploy.md` gives the command for a registry.

The job `image` of `ci.yml` runs `pnpm test:image` (`tools/acceptance/image.mjs`). From the packed packages it makes a project outside the repository, builds its image on a builder of its own (`docker-container`, BuildKit `v0.35.1` by digest, because the driver `docker` of a runner makes neither attestations nor OCI archives), checks that the SBOM and the provenance are there, runs the migrate and web roles as production runs them (read-only root, no capability, new volumes), and scans the image with Trivy `0.77.0` by digest. It fails on a fixable HIGH or CRITICAL vulnerability (`--ignore-unfixed`, SEC-19). The job needs no token and holds `contents: read` only.

A new fix in the base image fails the job. The remedy is to move the digest of `nodeRuntime` on purpose, with the version of the tag it came from. This is the point of the gate, and it was seen on the first run.

## Evidence

On 2026-12-17, on Docker 29.9.3 with Node.js 24.22.1:

- The digest that the site used, `sha256:5ce0671d…` (Node.js 26.13.1), had **5 fixable HIGH vulnerabilities**: glibc `CVE-2026-136270`, OpenSSL `CVE-2026-107494` and `CVE-2026-124709` (in `libc6`, `libssl3t64` and `openssl-provider-legacy`). The current digest, `sha256:709a0d20…` (Node.js 26.15.0), has none. The packages of the server in the image had none on either.
- The image of a new SQLite project builds to the end in about 50 s with no `migrations/` folder, carries an SPDX SBOM and a SLSA v1 provenance, runs as user 1000, has no `/bin/sh`, migrates on a new volume with a read-only root, serves `/health/ready` and the admin, and stops on SIGTERM with exit code 0. The full run of `pnpm test:image` takes about four minutes.
- The default mirror of the vulnerability database of Trivy, `mirror.gcr.io`, timed out after five minutes on this network. `ghcr.io/aquasecurity/trivy-db:2` took 14 s, so the script names it.

## Consequences

- Easier: the image that SEC-18 and SEC-19 talk about is built and scanned on every pull request, and a stale base image is a red job and not a finding of an audit later.
- Harder: the job needs the network for Docker Hub, `dhi.io`, `ghcr.io` and the registry of npm, and adds about five minutes. A runtime stage cannot hold a `RUN`.
- A project that exists must regenerate or edit its `Dockerfile` to get the hardened runtime, and its SQLite `compose.prod.yaml` to get the data volume. `bieberkit` does not rewrite a file of a project.
- Not done: the image of the site (§19.7) is not part of this gate, and neither is the signing of an image or the push to a registry. A project does that in its own pipeline with the command of `deploy.md`.

## Spec changes

- Section 19.1 and DEP-04: the build stage is `node:26-slim` and the runtime stage `dhi.io/node:26`, both by digest, as user 1000, and a stage with no shell has no `RUN`.
- Document history: this ADR.

## Follow-ups

- The maintainer sets the status to `Accepted`.
- The image of the site in the same job.
- Renovate for the three digests (`nodeRuntime`, Trivy, BuildKit), so that moving them is a pull request.
