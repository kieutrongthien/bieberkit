/**
 * BieberKit
 *
 * @file        packages/cli/src/check/rules/privacy.ts
 * @description The privacy rule of bieberkit check: the inventory of every pii field with its entity, whether it is encrypted and its retention rule (PDP-01).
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

import { piiFields } from '@bieberkit/data/schema';
import type { RuleReport } from '../rule.ts';
import type { Rule } from '../rule.ts';

export const privacyRule: Rule = {
  name: 'privacy',
  summary: 'Lists every field that holds personal data, with its entity and its retention rule (PDP-01).',
  run: () => [],
  async report({ app }): Promise<RuleReport> {
    let fields;
    try {
      fields = piiFields((await app()).entities);
    } catch (error) {
      // A project that does not load is reported by the rules that need it, with their own code.
      return {
        lines: [`pii inventory unavailable: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`],
        entries: [],
      };
    }
    const entries = fields.map((field) => ({
      entity: field.entity,
      field: field.field,
      key: field.key,
      encrypted: field.encrypted,
      // A rule of retention is declared on the entity (PDP-04); until an entity declares one, there is none.
      retention: 'none',
    }));
    const lines = entries.map(
      (entry) =>
        `pii ${entry.entity}.${entry.field}  encrypted: ${entry.encrypted ? 'yes' : 'no '}  retention: ${entry.retention}`,
    );
    return { lines, entries };
  },
};
