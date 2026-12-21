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

import { describeRetention, piiFields } from '@bieberkit/data/schema';
import type { EntityDef } from '@bieberkit/data';
import type { ProjectConfigInput } from '@bieberkit/core';
import { violation } from '../rule.ts';
import type { Rule, RuleReport, Violation } from '../rule.ts';

const PLUGIN = '@bieberkit/plugin-privacy';
const CONFIG = 'bieberkit.config.ts';

/** `requireRetention` of the options of the privacy plugin in the config of the project (PDP-01). */
function requiresRetention(config: ProjectConfigInput): boolean {
  for (const entry of config.plugins) {
    if (typeof entry === 'string' || entry[0] !== PLUGIN) continue;
    return Reflect.get(entry[1], 'requireRetention') === true;
  }
  return false;
}

const entitiesOf = async (app: () => Promise<{ entities: readonly EntityDef<string>[] }>) => {
  try {
    return (await app()).entities;
  } catch {
    // A project that does not load is reported by the rules that need it, with their own code.
    return undefined;
  }
};

export const privacyRule: Rule = {
  name: 'privacy',
  summary: 'Lists every field that holds personal data, with its entity and its retention rule (PDP-01).',
  async run({ app, config }): Promise<Violation[]> {
    const entities = await entitiesOf(app);
    if (entities === undefined) return [];
    const required = requiresRetention(config);
    const ruled = new Set(entities.filter((entity) => entity.retention !== undefined).map((entity) => entity.name));
    return piiFields(entities)
      .filter((field) => !ruled.has(field.entity))
      .map((field) =>
        violation(
          'privacy',
          'BK_PII_NO_RETENTION',
          CONFIG,
          1,
          `${field.entity}.${field.field} holds personal data and ${field.entity} has no retention rule.`,
          `Add retention: { after: '24 months', action: 'anonymize' } to ${field.entity}, or delete the field.`,
          required ? 'error' : 'warning',
        ),
      );
  },
  async report({ app }): Promise<RuleReport> {
    let fields;
    let entities: readonly EntityDef<string>[] = [];
    try {
      entities = (await app()).entities;
      fields = piiFields(entities);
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
      retention: describeRetention(entities.find((entity) => entity.name === field.entity)?.retention),
    }));
    const lines = entries.map(
      (entry) =>
        `pii ${entry.entity}.${entry.field}  encrypted: ${entry.encrypted ? 'yes' : 'no '}  retention: ${entry.retention}`,
    );
    return { lines, entries };
  },
};
