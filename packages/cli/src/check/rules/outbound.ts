/**
 * BieberKit
 *
 * @file        packages/cli/src/check/rules/outbound.ts
 * @description Rule outbound: the server of a project calls other systems through http.fetch, which blocks private, loopback and metadata addresses, and not through fetch or an HTTP client (SEC-06).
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

import { lineAt, matchesInCode } from '../code.ts';
import type { Rule, Violation } from '../rule.ts';
import { isCode, violation } from '../rule.ts';

/** Only the server: the site and the admin call the API of their own project, which is not what an attacker can point somewhere else. */
const SERVER = /^apps\/server\//;

/** `fetch(` of the global, and the client of `node:http` and `node:https`. `http.fetch(` and `this.fetch(` have a dot before `fetch`. */
const CALLS: readonly RegExp[] = [
  /(?<![.\w$])fetch\s*\(/g,
  /\bglobalThis\s*\.\s*fetch\s*\(/g,
  /\bhttps?\s*\.\s*(?:request|get)\s*\(/g,
  // `import { request } from 'node:https'`, which is the same client with another name.
  /\bimport\s*\{[^}]*\b(?:request|get)\b[^}]*\}\s*from\s*(['"])(?:node:)?https?\1/g,
];

/** Libraries that make HTTP requests of their own. Anything that they reach is not seen by the guard of `http.fetch`. */
const CLIENTS = 'axios|got|node-fetch|cross-fetch|isomorphic-fetch|undici|ky|superagent|needle';
const CLIENT_IMPORT = new RegExp(
  `\\b(?:import\\s+(?:type\\s+)?(?:[\\w*\${}\\s,]+?\\s+from\\s+)?|require\\s*\\(\\s*|import\\s*\\(\\s*)(['"])(?:${CLIENTS})(?:/[^'"\\n]*)?\\1`,
  'g',
);

export const outboundRule: Rule = {
  name: 'outbound',
  summary: 'The server calls other systems with http.fetch, which refuses private addresses, not with fetch (SEC-06).',
  run: ({ files }) => {
    const found: Violation[] = [];
    for (const file of files.filter((one) => isCode(one) && SERVER.test(one.path))) {
      const at = new Set<number>();
      for (const pattern of [...CALLS, CLIENT_IMPORT]) {
        for (const match of matchesInCode(file.text, pattern)) at.add(lineAt(file.text, match.index));
      }
      for (const line of [...at].toSorted((a, b) => a - b)) {
        found.push(
          violation(
            'outbound',
            'BK_OUTBOUND_RAW',
            file.path,
            line,
            'An outbound request does not go through http.fetch.',
            'Use http.fetch (createHttpFetch of @bieberkit/http): it blocks private, loopback and metadata addresses unless an allowlist permits them (SEC-06). A fixed address of your own may stay, with `// bieberkit-ignore BK_OUTBOUND_RAW: <why>`.',
          ),
        );
      }
    }
    return found;
  },
};
