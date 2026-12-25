<!--
  BieberKit

  @file        docs/adr/README.md
  @description Index and process for architecture decision records.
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

# Architecture decision records

An ADR records one decision, the options considered and the consequences. The technology baseline in spec section 3 changes only through an ADR. Use the skill `bieberkit-write-adr` or copy [0000-template.md](0000-template.md).

Status values: `Proposed`, `Accepted`, `Rejected`, `Superseded by NNNN`. Only the maintainer accepts an ADR.

## Index

| No.                                                      | Title                                                                                                                              | Status             |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| [0001](0001-record-architecture-decisions.md)            | Record architecture decisions                                                                                                      | Accepted           |
| [0002](0002-formatter-oxfmt.md)                          | Formatter: Oxfmt, with conditions                                                                                                  | Accepted           |
| [0003](0003-logging-binding.md)                          | Logging: a port in core, pino behind a contract package                                                                            | Accepted           |
| [0004](0004-content-editor.md)                           | Content editor: Tiptap 3                                                                                                           | Accepted           |
| [0005](0005-mariadb-support-level.md)                    | MariaDB support level                                                                                                              | Accepted           |
| [0006](0006-docs-site.md)                                | Documentation site generator and hosting                                                                                           | Accepted           |
| [0007](0007-generated-project-license.md)                | Default license of generated projects                                                                                              | Accepted           |
| [0008](0008-orm-and-dialects.md)                         | ORM and dialects: MikroORM 7, with rules from the spike                                                                            | Accepted           |
| [0009](0009-define-entity-api.md)                        | defineEntity and the field DSL                                                                                                     | Accepted           |
| [0010](0010-queue-drivers.md)                            | Queue drivers: BullMQ on Valkey and a database driver                                                                              | Accepted           |
| [0011](0011-plugin-manifest-and-migrations.md)           | Plugin manifest, resolver and per-plugin migrations                                                                                | Accepted           |
| [0012](0012-authentication.md)                           | Authentication: Better Auth on MikroORM's Kysely                                                                                   | Accepted           |
| [0013](0013-authorization.md)                            | Authorization: an own CASL to MikroORM translator                                                                                  | Accepted           |
| [0014](0014-release-pipeline.md)                         | Release pipeline: trusted publishing from tarballs                                                                                 | Accepted           |
| [0015](0015-runtime-dependencies-of-phase-1.md)          | Runtime dependencies of Phase 1                                                                                                    | Accepted           |
| [0016](0016-cache-engines.md)                            | Cache engines: BentoCache drivers and ioredis                                                                                      | Accepted           |
| [0017](0017-storage-disks.md)                            | Storage disks: FlyDrive, visibility as a prefix                                                                                    | Accepted           |
| [0018](0018-mail-transport.md)                           | Mail: nodemailer behind a transport port                                                                                           | Accepted           |
| [0019](0019-queue-wake-listen-notify.md)                 | Queue wake: LISTEN/NOTIFY on PostgreSQL                                                                                            | Accepted           |
| [0020](0020-bullmq-install-script.md)                    | BullMQ and the install script of msgpackr-extract                                                                                  | Accepted           |
| [0021](0021-tenants-are-ours.md)                         | Tenants are ours: no organization plugin                                                                                           | Accepted           |
| [0022](0022-pino-redaction-through-the-sanitizer.md)     | The pino adapter redacts with the sanitizer of core                                                                                | Accepted           |
| [0023](0023-observability-without-an-sdk.md)             | Traces and metrics without an SDK                                                                                                  | Accepted           |
| [0024](0024-the-server-package.md)                       | A package that boots the process roles: `@bieberkit/server`                                                                        | Accepted           |
| [0025](0025-the-admin-stack.md)                          | The admin stack of the first slice: React, Ant Design, TanStack Query and Router, Vite, Playwright                                 | Accepted           |
| [0026](0026-deployment-files.md)                         | The deployment files: images, proxy, backup                                                                                        | Accepted           |
| [0027](0027-table-prefix.md)                             | One prefix for every table of the framework: `bk_`                                                                                 | Accepted           |
| [0028](0028-test-app-platform-services.md)               | The test app reuses the mail and cache contracts                                                                                   | Proposed           |
| [0029](0029-terminal-prompts.md)                         | Terminal prompts: @clack/prompts behind a port of the kit                                                                          | Accepted           |
| [0030](0030-setting-declarations.md)                     | Settings are declared with `defineSetting` and contributed under `settings`                                                        | Accepted           |
| [0031](0031-policy-port.md)                              | The authenticator reads policies through a `PolicyReader` port                                                                     | Accepted           |
| [0032](0032-audit-holds.md)                              | Legal holds on audit entries are a framework table                                                                                 | Accepted           |
| [0033](0033-entity-extensions.md)                        | Entity extensions: fields of another plugin's entity in a 1:1 table                                                                | Accepted           |
| [0034](0034-extension-record-key.md)                     | The row of an extension is keyed by a unique `record`, not by the id of the target                                                 | Accepted           |
| [0035](0035-admin-tables-forms-and-checks.md)            | The admin draws tables, forms and long lists with Ant Design, and checks accessibility with axe                                    | Accepted           |
| [0036](0036-file-fields.md)                              | A file field holds the id of a media record, and the browser sends the file to the storage                                         | Accepted           |
| [0037](0037-plugin-admin-code.md)                        | A plugin adds code to the admin as modules that the web role serves and the admin loads                                            | Superseded by 0040 |
| [0038](0038-content-tree-and-block-format.md)            | Content is versioned blocks, drawn through one element tree                                                                        | Accepted           |
| [0039](0039-admin-font.md)                               | The admin bundles the font Be Vietnam Pro                                                                                          | Proposed           |
| [0040](0040-plugin-owned-admin.md)                       | A plugin ships its own admin UI, and a project builds its admin from its plugins                                                   | Accepted           |
| [0041](0041-single-is-one-tenant.md)                     | A `single` project is a project with one default tenant                                                                            | Accepted           |
| [0042](0042-what-a-tenant-reaches.md)                    | A tenant reaches only what is its own                                                                                              | Accepted           |
| [0043](0043-image-variants-with-sharp.md)                | Image variants with sharp, installed by the project                                                                                | Accepted           |
| [0044](0044-local-disk-signs-its-urls.md)                | The local disk signs its own URLs                                                                                                  | Accepted           |
| [0045](0045-import-and-export.md)                        | Import and export                                                                                                                  | Accepted           |
| [0046](0046-delete-rule-of-optional-tenant-relations.md) | The delete rule of an optional relation between tenant entities                                                                    | Proposed           |
| [0047](0047-access-through-relations.md)                 | Access through a relation is the access of a direct call                                                                           | Proposed           |
| [0048](0048-conditions-on-tenant-relations.md)           | Conditions on a relation whose foreign key holds the tenant                                                                        | Proposed           |
| [0049](0049-public-site-node-runtime.md)                 | Node.js runtime for the public site                                                                                                | Proposed           |
| [0050](0050-content-editor-integration.md)               | Lazy Tiptap admin field and shared content preview                                                                                 | Proposed           |
| [0051](0051-public-site-consent.md)                      | Store and apply consent for optional site scripts                                                                                  | Proposed           |
| [0052](0052-admin-managed-site-redirects.md)             | Store and apply admin-managed redirects and removals                                                                               | Proposed           |
| [0053](0053-localized-publication.md)                    | Publish localized snapshots and preserve former paths                                                                              | Proposed           |
| [0054](0054-lighthouse-site-release-gate.md)             | Check real CMS pages with Lighthouse CI                                                                                            | Accepted           |
| [0055](0055-public-site-shutdown.md)                     | Drain the public site before closing its listener                                                                                  | Proposed           |
| [0056](0056-plugin-content-blocks.md)                    | Register a plugin's content blocks in each application                                                                             | Accepted           |
| [0057](0057-cms-starter.md)                              | Compose a CMS starter from editorial plugins                                                                                       | Accepted           |
| [0058](0058-hardened-server-image.md)                    | Run the server image on the hardened Node image, with attestations and a Trivy gate                                                | Proposed           |
| [0059](0059-realtime-signals.md)                         | Realtime sends signals, not data, from the outbox through Valkey to SSE                                                            | Proposed           |
| [0060](0060-mail-templates.md)                           | Mail templates are React Email components under a subpath of `mail`, with en, vi and zh                                            | Proposed           |
| [0061](0061-search-token-table.md)                       | Search: a contract with a token table                                                                                              | Proposed           |
| [0062](0062-webhooks.md)                                 | Webhooks: a plugin, and a queue that fans an event out                                                                             | Proposed           |
| [0063](0063-workflows.md)                                | Workflows: a package with persistent runs, waits and compensation                                                                  | Accepted           |
| [0064](0064-privacy-retention-and-requests.md)           | Privacy: retention, data subject requests, the inventory and the audit of reads                                                    | Proposed           |
| [0065](0065-pdf-documents.md)                            | PDF documents rendered in the worker with react-pdf, in `@bieberkit/documents`                                                     | Proposed           |
| [0066](0066-custom-fields.md)                            | Custom fields at runtime: an extension with one JSON column, checked against definitions of the tenant, in `plugins/custom-fields` | Proposed           |
| [0067](0067-registry.md)                                 | The registry: copy-in blocks for the admin, the site and the server, bundled with the CLI                                          | Proposed           |
| [0068](0068-admin-policy-media-src.md)                   | The policy of the admin allows media from its own origin and from the bucket                                                       | Proposed           |
| [0069](0069-dev-runs-the-migrations.md)                  | `bieberkit dev` applies the migrations of the project, as `migrate` does, and makes no tables from the entities                    | Proposed           |
| [0070](0070-shipped-skills-with-references.md)           | The skills of a new project grow to fourteen, carry references and compiled examples, and are mirrored for Claude Code             | Proposed           |
| [0071](0071-a-job-over-its-timeout-is-told-to-stop.md)   | A job over its timeout is told to stop by a signal, and its next delivery waits for it, at most 10 seconds                         | Accepted           |

## Needed for the Phase 0 gate

The gate "ADRs accepted" (spec section 25) needs decisions on the items below. Spikes that feed them are listed in spec section 26.

| Topic              | Questions to settle                                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------------------------------------- |
| ORM and dialects   | MikroORM 7 `defineEntity` on PostgreSQL, MySQL 8.4 and SQLite, support tiers, collation and money handling            |
| Plugin manifest    | Static manifest in `package.json` (PLG-07), resolution order, collisions, per-plugin migrations (DATA-24)             |
| `defineEntity` API | Field DSL, compilation to MikroORM metadata, JSON Schema, Zod Mini and CASL, escape hatches                           |
| Authentication     | Better Auth through a MikroORM adapter that shares the request transaction, on all three dialects                     |
| Authorization      | CASL rules to SQL: `@ucast/sql` on MikroORM 7, or an own translator with a small operator set                         |
| Queue drivers      | BullMQ on Valkey and the database driver behind one contract, outbox dispatch                                         |
| Release pipeline   | npm trusted publishing, protected tags, no shared cache, `id-token: write` only on the publish job (SEC-15 to SEC-21) |
| Content editor     | Lexical or Tiptap for block JSON content (spec section 16.5)                                                          |
| Formatter          | Oxfmt, or the Biome formatter as fallback                                                                             |
