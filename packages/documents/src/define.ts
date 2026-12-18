/**
 * BieberKit
 *
 * @file        packages/documents/src/define.ts
 * @description What a module says about a printable document: the record it prints, the permission it needs and the file of its template (MOD-14, DOC-01).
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

import { BkError } from '@bieberkit/core';

/** A font that a project gives to the renderer, besides the one that the package bundles. */
export interface DocumentFont {
  /** The name that a template sets `fontFamily` to. */
  readonly family: string;
  /** A `file:` URL of a TTF or WOFF file. */
  readonly src: URL;
  readonly weight?: number;
}

export interface DocumentDef {
  /** `<module>.<what>`, such as `sales.invoice`. */
  readonly name: string;
  /** The entity that it prints, such as `sales.Invoice`. It needs `api.get`: the record is read as a person reads it. */
  readonly entity: string;
  /** What a person needs to print it. The permission is added to those of the app, so that a role can hold it. */
  readonly permission: string;
  /**
   * A module of the project whose default export is `(data, helpers) => element`. A thread loads it, so it is a `.ts`, `.js` or `.mjs`
   * file: write the element with `createElement`, or build a `.tsx` first. A caller never chooses it.
   */
  readonly template: URL;
  /** The name by language. English is needed. */
  readonly label: Readonly<Record<string, string>>;
  /** Fonts that the template uses besides the bundled Noto Sans. Chinese needs one. */
  readonly fonts?: readonly DocumentFont[];
}

const NAME = /^[a-z][a-z0-9-]*\.[A-Za-z][A-Za-z0-9-]*$/;
const LOADABLE = /\.(?:ts|js|mjs)$/;

const invalid = (name: string, problem: string, fix: string): BkError =>
  new BkError(`"${name}" is not a document: ${problem} ${fix}`, { code: 'DOCUMENT_DEF_INVALID', fix });

/** Declares a document that can be printed. It checks the declaration and returns it. */
export function defineDocument(def: DocumentDef): DocumentDef {
  if (!NAME.test(def.name)) {
    throw invalid(def.name, 'its name is not <module>.<what>.', 'Name it like sales.invoice.');
  }
  if (def.entity === '' || def.permission === '') {
    throw invalid(
      def.name,
      'it names no entity or no permission.',
      'Give the entity that it prints and the permission that it needs.',
    );
  }
  if (typeof def.label['en'] !== 'string' || def.label['en'] === '') {
    throw invalid(def.name, 'it has no English label.', 'Give label: { en: "Invoice" }.');
  }
  if (def.template.protocol !== 'file:') {
    throw invalid(def.name, 'its template is not a file.', 'Give template: new URL("./invoice.ts", import.meta.url).');
  }
  if (!LOADABLE.test(def.template.pathname)) {
    throw invalid(
      def.name,
      'its template is not a .ts, .js or .mjs module, which is what a thread can load.',
      'Write the element with createElement in a .ts file, or build the .tsx and give the .js that it makes.',
    );
  }
  return def;
}

declare module '@bieberkit/core' {
  interface ModuleContributions {
    /** The documents of the module that a person may print as a PDF (MOD-14). */
    readonly documents?: readonly DocumentDef[];
  }
}
