/**
 * BieberKit
 *
 * @file        tools/lib/template-index.ts
 * @description Bundles starter templates for distribution with the scaffolder (§12).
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

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { format } from 'oxfmt';
import { CliError } from '../../packages/cli/src/errors.ts';
import { builtinTemplates } from '../../templates/index.ts';

const path = 'packages/create/src/scaffold/template-index.ts';
const HEADER =
  '/**\n * BieberKit\n *\n * @file        packages/create/src/scaffold/template-index.ts\n * @description Bundled starter definitions generated from the templates directory (§12).\n * @author      Bieber Kieu <kieutrongthien@gmail.com>\n * @generated   pnpm manifests:write\n * @copyright   Copyright (c) 2026 Bieber Kieu\n * @license     Apache-2.0\n *\n * Licensed under the Apache License, Version 2.0 (the "License");\n * you may not use this file except in compliance with the License.\n * You may obtain a copy of the License at\n *\n *     http://www.apache.org/licenses/LICENSE-2.0\n *\n * Unless required by applicable law or agreed to in writing, software\n * distributed under the License is distributed on an "AS IS" BASIS,\n * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.\n * See the License for the specific language governing permissions and\n * limitations under the License.\n *\n * SPDX-License-Identifier: Apache-2.0\n */\n\n';

export async function syncTemplateIndex(root: string, write: boolean): Promise<void> {
  const source =
    HEADER +
    "import type { Template } from './templates.ts';\n\n" +
    `export const BUILTIN_TEMPLATES: Readonly<Record<string, Template>> = ${JSON.stringify(builtinTemplates, null, 2)};\n`;
  const formatted = await format(path, source, { singleQuote: true, printWidth: 120 });
  if (formatted.errors.length !== 0) {
    throw new CliError('Could not format the generated starter templates.', {
      code: 'BK_TEMPLATE_INDEX_FORMAT',
      fix: 'Check the template definitions and formatter diagnostics.',
    });
  }
  const target = join(root, path);
  if (existsSync(target) && readFileSync(target, 'utf8') === formatted.code) return;
  if (!write) {
    throw new CliError(`${path} is missing or stale.`, {
      code: 'BK_TEMPLATE_INDEX_STALE',
      fix: 'Run pnpm manifests:write and review the generated index.',
    });
  }
  writeFileSync(target, formatted.code);
}
