/**
 * BieberKit
 *
 * @file        tools/lib/test-matrix.ts
 * @description The plan of the dialect matrix: which dialects a run covers, what each needs of the environment, and the environment that its vitest run gets (section 21, M2.7).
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

export const DIALECTS = ['sqlite', 'postgres', 'mysql'] as const;
export type MatrixDialect = (typeof DIALECTS)[number];

/** The variable that holds the server of a dialect, which the services script of the repository exports. */
export const SERVER_VARIABLE: Readonly<Record<'postgres' | 'mysql', string>> = {
  postgres: 'DATABASE_URL_POSTGRES',
  mysql: 'DATABASE_URL_MYSQL',
};

export interface MatrixRun {
  readonly dialect: MatrixDialect;
  /** What the vitest run of this dialect gets on top of the environment of the caller. */
  readonly env: Readonly<Record<string, string>>;
}

export class MatrixError extends Error {}

const isDialect = (value: string): value is MatrixDialect => DIALECTS.some((dialect) => dialect === value);

/**
 * One run for each dialect that was asked for, all three by default. A server dialect with no URL is an error: a matrix that skips
 * one would pass with one database (TST-03). `BK_TEST_DIALECT` makes the test apps of the plugins open that dialect, and
 * `BK_REQUIRE_DIALECTS=all` makes the suites of every dialect fail instead of skip when a server is missing.
 */
export function planOf(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): MatrixRun[] {
  const asked = argv.length === 0 ? [...DIALECTS] : argv;
  const unknown = asked.filter((name) => !isDialect(name));
  if (unknown.length > 0) {
    throw new MatrixError(`${unknown.join(', ')} is not a dialect. The dialects are ${DIALECTS.join(', ')}.`);
  }
  const runs: MatrixRun[] = [];
  for (const name of new Set(asked)) {
    if (!isDialect(name)) continue;
    if (name !== 'sqlite') {
      const variable = SERVER_VARIABLE[name];
      if ((env[variable] ?? '') === '') {
        throw new MatrixError(
          `${name} needs ${variable}. sh tools/test-services.sh start, then sh tools/test-services.sh env.`,
        );
      }
    }
    runs.push({ dialect: name, env: { BK_TEST_DIALECT: name, BK_REQUIRE_DIALECTS: 'all' } });
  }
  return runs;
}
