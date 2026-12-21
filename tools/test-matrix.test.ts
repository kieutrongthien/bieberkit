/**
 * BieberKit
 *
 * @file        tools/test-matrix.test.ts
 * @description Tests of the plan of the dialect matrix: the default is all three dialects, and a server without a URL is an error (TST-03, M2.7).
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

import { describe, expect, it } from 'vitest';
import { MatrixError, planOf } from './lib/test-matrix.ts';

const SERVERS = { DATABASE_URL_POSTGRES: 'postgres://x', DATABASE_URL_MYSQL: 'mysql://x' };

describe('TST-03 the plan of the dialect matrix', () => {
  it('TST-03 runs SQLite, PostgreSQL and MySQL by default, each with its own dialect and every dialect required', () => {
    const runs = planOf([], SERVERS);
    expect(runs.map((run) => run.dialect)).toEqual(['sqlite', 'postgres', 'mysql']);
    expect(runs[1]?.env).toEqual({ BK_TEST_DIALECT: 'postgres', BK_REQUIRE_DIALECTS: 'all' });
  });

  it('TST-03 runs only the dialects that were named, once each', () => {
    expect(planOf(['mysql', 'mysql', 'sqlite'], SERVERS).map((run) => run.dialect)).toEqual(['mysql', 'sqlite']);
  });

  it('TST-03 SQLite needs no server', () => {
    expect(planOf(['sqlite'], {}).map((run) => run.dialect)).toEqual(['sqlite']);
  });

  it.each([
    ['postgres', { DATABASE_URL_MYSQL: 'mysql://x' }, 'DATABASE_URL_POSTGRES'],
    ['mysql', { DATABASE_URL_POSTGRES: 'postgres://x', DATABASE_URL_MYSQL: '' }, 'DATABASE_URL_MYSQL'],
  ])('TST-03 %s without its server is refused, naming the variable', (dialect, env, variable) => {
    expect(() => planOf([dialect], env)).toThrow(variable);
    expect(() => planOf([dialect], env)).toThrow(MatrixError);
  });

  it('TST-03 a name that is not a dialect is refused', () => {
    expect(() => planOf(['oracle'], SERVERS)).toThrow('oracle is not a dialect');
  });
});
