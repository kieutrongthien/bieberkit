/**
 * BieberKit
 *
 * @file        tools/lib/bundle-docs.ts
 * @description Decides which docs travel in each package, and makes their text and the llms.txt index of the framework (spec section 22.1).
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

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** A file to write, relative to the root of the repository. */
export interface Bundled {
  readonly path: string;
  readonly content: string;
}

/**
 * The docs of `docs/` that each package carries in its `docs/` folder: the module spec of the package, and the guides that are about
 * what the package does. A package that has none carries its README there, so each package has its docs in one place.
 */
export const PACKAGE_DOCS: Readonly<Record<string, readonly string[]>> = {
  'packages/core': [
    'modules/core.md',
    'modules/file-layout.md',
    'modules/plugin-hardening.md',
    'modules/deploy.md',
    'guides/writing-a-plugin.md',
  ],
  'packages/data': ['modules/data.md', 'modules/realtime.md'],
  'packages/http': ['modules/http.md'],
  'packages/auth': ['modules/auth.md'],
  'packages/queue': ['modules/queue.md'],
  'packages/cache': ['modules/cache.md'],
  'packages/storage': ['modules/storage.md'],
  'packages/mail': ['modules/mail.md'],
  'packages/log': ['modules/log.md'],
  'packages/search': ['modules/search.md'],
  'packages/content': ['modules/content.md'],
  'packages/documents': ['modules/documents.md'],
  'packages/transfer': ['modules/transfer.md'],
  'packages/workflows': ['modules/workflows.md'],
  'packages/testing': ['modules/testing.md'],
  'packages/mcp': ['modules/mcp.md'],
  'packages/server': ['modules/server.md'],
  'packages/cli': ['modules/cli.md', 'modules/registry.md'],
  'packages/admin-core': ['modules/admin.md'],
  'packages/admin-antd': ['modules/admin.md'],
  'plugins/custom-fields': ['modules/custom-fields.md'],
  'plugins/privacy': ['modules/privacy.md'],
  'plugins/webhooks': ['modules/webhooks.md'],
};

/** The docs that no package carries, with the reason: they describe the design of several packages at once, or a slice of work. */
export const UNBUNDLED_DOCS: Readonly<Record<string, string>> = {
  'modules/README.md': 'the index of the module specs of the repository',
  'modules/_template.md': 'the template of a module spec',
  'modules/admin-account.md': 'the design of the account screens, over four packages',
  'modules/admin-identity.md': 'the design of the admin identity, over four packages',
  'modules/admin-screens.md': 'the design of the admin screens, over several packages',
  'modules/admin-ux.md': 'the design of the admin, over several packages',
  'modules/article-sections.md': 'the design of article sections, over a plugin and the scaffolder',
  'modules/base-plugins-complete.md': 'the design of six base plugins, which carry their own README',
  'modules/cms-ux.md': 'the design of the CMS screens, over several packages',
  'modules/composition.md': 'the design of composition routes, over several packages',
  'modules/plugin-admin.md': 'the design of the admin part of a plugin, over several packages',
  'modules/plugins.md': 'the design of six base plugins, which carry their own README',
  'modules/public-forms.md': 'the design of public forms, over several packages',
};

export interface PackageFacts {
  readonly dir: string;
  readonly name: string;
  readonly version: string;
}

/** The published packages of the repository: `packages/*` and `plugins/*` that are not private. */
export function packagesOf(root: string): PackageFacts[] {
  return ['packages', 'plugins'].flatMap((folder) =>
    readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
      const path = join(root, folder, entry.name, 'package.json');
      if (!entry.isDirectory() || !existsSync(path)) return [];
      const json: unknown = JSON.parse(readFileSync(path, 'utf8'));
      if (typeof json !== 'object' || json === null || Reflect.get(json, 'private') === true) return [];
      const name = Reflect.get(json, 'name');
      const version = Reflect.get(json, 'version');
      return typeof name === 'string' && typeof version === 'string'
        ? [{ dir: `${folder}/${entry.name}`, name, version }]
        : [];
    }),
  );
}

const HEADER = /^<!--[\s\S]*?-->\n\s*/;
const titleOf = (text: string, fallback: string): string => /^# (.+)$/m.exec(text)?.[1] ?? fallback;
const describeOf = (text: string): string => /@description\s+(.+)/.exec(text)?.[0].replace(/@description\s+/, '') ?? '';

/** The text of a doc inside a package: what it says is the version that this tarball is (section 22.1). */
function stamped(text: string, facts: PackageFacts): string {
  const header = HEADER.exec(text)?.[0] ?? '';
  return `${header}> Bundled with ${facts.name} ${facts.version}: this text matches the installed version.\n\n${text.slice(header.length)}`;
}

/** Every file that the bundle writes: the docs of each package, and the `llms.txt` of core that lists them all. */
export function bundleDocs(root: string): Bundled[] {
  const files: Bundled[] = [];
  const index: string[] = [];
  for (const facts of packagesOf(root)) {
    const sources = PACKAGE_DOCS[facts.dir] ?? [];
    const docs =
      sources.length > 0
        ? sources.map((source) => ({ from: join(root, 'docs', source), file: source.split('/').pop() ?? source }))
        : [{ from: join(root, facts.dir, 'README.md'), file: `${facts.name.split('/').pop()}.md` }];
    const lines: string[] = [];
    for (const doc of docs) {
      const text = readFileSync(doc.from, 'utf8');
      files.push({ path: `${facts.dir}/docs/${doc.file}`, content: stamped(text, facts) });
      const about = describeOf(text);
      lines.push(
        `- [${titleOf(text, doc.file)}](node_modules/${facts.name}/docs/${doc.file})${about === '' ? '' : `: ${about}`}`,
      );
    }
    index.push(`## ${facts.name} ${facts.version}`, '', ...lines, '');
  }
  const core = packagesOf(root).find((facts) => facts.name === '@bieberkit/core');
  const llms = [
    '# BieberKit',
    '',
    `> An open-source TypeScript framework for management-style web apps and APIs. Each installed package carries its docs in \`node_modules/<package>/docs/\`; this index lists them at the versions installed with @bieberkit/core ${core?.version ?? ''}.`,
    '',
    ...index,
  ];
  files.push({ path: 'packages/core/docs/llms.txt', content: `${llms.join('\n').trimEnd()}\n` });
  return files;
}
