/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/services/extension.ts
 * @description customFields: the extension that an entity opts in with, one optional JSON field that the definitions of the tenant check on every write (CF-01).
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

import * as z from 'zod/mini';
import { dataError, defineExtension, f, snake } from '@bieberkit/data';
import type { ExtensionDef } from '@bieberkit/data';
import { boundOf } from './bound.ts';

/** The name of the field that every opted-in entity gets. */
export const FIELD = 'customFields';

export interface CustomFieldsOptions {
  /** `<module>.<Entity>`, the entity that gets the field, which is also the key that the extension is under in `extends`. */
  readonly entity: string;
  /** The permission that the field asks for to be read (AUTHZ-02). Without it, whoever reads the record reads the values, and `bieberkit check` warns about it (`BK_CF_NO_FIELD_PERMISSION`). */
  readonly read?: string;
  /** The permission that the field asks for to be written. */
  readonly update?: string;
}

const ENTITY = /^([a-z][a-z0-9-]*)\.([A-Z][A-Za-z0-9]*)$/;

/** The table of the extension of an entity, or `undefined` for a name that is not `<module>.<Entity>`. */
export function tableOf(entity: string): string | undefined {
  const found = ENTITY.exec(entity);
  if (found === null) return undefined;
  const name = found[2] ?? '';
  // `snake` of a name that starts with a capital leaves a leading underscore, so the first letter goes down before.
  return `cf_${snake((found[1] ?? '').replaceAll('-', '_'))}_${snake(name.slice(0, 1).toLowerCase() + name.slice(1))}`;
}

/**
 * Opts an entity in to custom fields: `extends: { 'sales.Invoice': customFields({ entity: 'sales.Invoice' }) }`. The values are one
 * JSON object in a table of the plugin, with one row for each record (ADR 0033), and travel with the record. A write is checked
 * against the definitions of the tenant (CF-03).
 */
export function customFields(options: CustomFieldsOptions): ExtensionDef {
  const table = tableOf(options.entity);
  if (table === undefined) {
    throw dataError(
      'DATA_EXTENSION_INVALID',
      500,
      `"${options.entity}" is not the name of an entity.`,
      "Write it as <module>.<Entity>, such as 'sales.Invoice'.",
    );
  }
  const entity = options.entity;
  // The schema is made once, and reads the definitions of the tenant at each write.
  const values = z.record(z.string(), z.unknown()).check(
    z.superRefine(async (given, context) => {
      for (const problem of await boundOf().problems(entity, given)) {
        context.addIssue({ code: 'custom', message: problem.message, path: [problem.key], input: given });
      }
    }),
  );
  const field = f
    .custom({
      column: { type: 'json' },
      jsonSchema: { type: 'object', additionalProperties: true },
      zod: values,
      tsType: 'Record<string, unknown>',
      admin: { widget: 'custom-fields' },
    })
    .optional();
  return defineExtension({
    table,
    fields: { [FIELD]: field },
    ...(options.read === undefined && options.update === undefined
      ? {}
      : {
          permissions: {
            fields: {
              [FIELD]: {
                ...(options.read === undefined ? {} : { read: options.read }),
                ...(options.update === undefined ? {} : { update: options.update }),
              },
            },
          },
        }),
  });
}
