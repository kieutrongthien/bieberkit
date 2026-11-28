/**
 * BieberKit
 *
 * @file        packages/transfer/src/contract.ts
 * @description What a kind of data says about itself to be exported: its columns, who may, and how its rows are read (IO-01, ADR 0045).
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
import type { RouteContext } from '@bieberkit/http';

export type ColumnKind = 'text' | 'integer' | 'decimal' | 'boolean' | 'date' | 'dateTime' | 'choice';

export interface TransferColumn {
  /** Stable: the name of the value in a row. */
  readonly key: string;
  /** The header of the file, by language. */
  readonly label: Readonly<Record<string, string>>;
  readonly kind: ColumnKind;
  /** The values of a choice. */
  readonly values?: readonly string[];
}

/**
 * Who asked, and what the authorizer answers about them. In the job it is made again for the person who asked, so a right that was
 * taken away while the job waited is honored (Q-10).
 */
export type TransferContext = Pick<
  RouteContext,
  'principal' | 'tenantId' | 'requestId' | 'log' | 'services' | 'can' | 'access' | 'allows'
>;

export interface ReadInput {
  /** The query of the list that the person looks at: its filters, search and sort. */
  readonly query: Readonly<Record<string, string>>;
  /** Only these rows, at most `limit` of them in one call. */
  readonly ids?: readonly string[];
  readonly cursor?: string;
  readonly limit: number;
}

export interface ReadPage {
  readonly rows: readonly Readonly<Record<string, unknown>>[];
  readonly nextCursor?: string;
}

export interface TransferExport {
  /** What a person needs to export this. */
  readonly permission: string;
  /** Whether the caller may export. Without it, whether they hold `permission`. */
  permits?(context: TransferContext): Promise<boolean>;
  /** The keys of the columns that the caller may read. Without it, or with `undefined`, every column. */
  readable?(context: TransferContext): Promise<ReadonlySet<string> | undefined>;
  /**
   * Which rows the caller reaches, as a text: `undefined` for every row. The link to a file is given again only to a caller who
   * reaches every row, or the same rows as when the file was made.
   */
  reach?(context: TransferContext): Promise<string | undefined>;
  /** One page of the rows that the caller may read. It refuses a query that the caller may not make. */
  read(input: ReadInput, context: TransferContext): Promise<ReadPage>;
}

export interface TransferDef {
  /** `<module>.<what>`, such as `users.people`, or the name of an entity. */
  readonly name: string;
  readonly label: Readonly<Record<string, string>>;
  readonly columns: readonly TransferColumn[];
  readonly export?: TransferExport;
}

const NAME = /^[a-z][a-z0-9-]*\.[A-Za-z][A-Za-z0-9-]*$/;

/** Declares a kind of data that can be exported. It checks the declaration and returns it. */
export function defineTransfer(def: TransferDef): TransferDef {
  const keys = def.columns.map((column) => column.key);
  if (!NAME.test(def.name) || keys.length === 0 || new Set(keys).size !== keys.length) {
    throw new BkError(`"${def.name}" is not a transfer.`, {
      code: 'TRANSFER_DEF_INVALID',
      fix: 'Name it like users.people, and give it at least one column, each with a key of its own.',
    });
  }
  return def;
}

declare module '@bieberkit/core' {
  interface ModuleContributions {
    /** The kinds of data of the module that are exported, besides its entities (IO-01). */
    readonly transfers?: readonly TransferDef[];
  }
}
