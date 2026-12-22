/**
 * BieberKit
 *
 * @file        packages/cli/src/check/rules/custom-fields.ts
 * @description The rule that warns when an entity opts in to custom fields and gives no permission to read them (CF-04, AUTHZ-02).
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

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { extensionRefsOf, MODULES_DIR } from '@bieberkit/server';
import type { Rule, Violation } from '../rule.ts';
import { violation } from '../rule.ts';

/** The widget that `customFields()` of the plugin gives its field, which is how the rule knows the extension. */
const WIDGET = 'custom-fields';
const FIELD = 'customFields';

export const customFieldsRule: Rule = {
  name: 'custom-fields',
  summary:
    'An entity that opts in to custom fields says who may read them: without a read permission, whoever reads the record reads the values (CF-04, AUTHZ-02).',
  run: async ({ app, root }) => {
    const { modules } = await app();
    const found: Violation[] = [];
    for (const ref of extensionRefsOf(modules)) {
      if (ref.extension.fields[FIELD]?.admin?.widget !== WIDGET) continue;
      if (ref.extension.permissions.fields[FIELD]?.read !== undefined) continue;
      const path = `${MODULES_DIR}/${ref.module}/module.ts`;
      found.push(
        violation(
          'custom-fields',
          'BK_CF_NO_FIELD_PERMISSION',
          existsSync(join(root, path)) ? path : ref.module,
          1,
          `${ref.target} opts in to custom fields with no read permission, so whoever can read a record of it can read its custom values.`,
          `Pass a permission: customFields({ entity: '${ref.target}', read: 'custom-fields.read-values' }), and give it to the roles that may see the values.`,
          'warning',
        ),
      );
    }
    return found;
  },
};
