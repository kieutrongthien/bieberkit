/**
 * BieberKit
 *
 * @file        packages/create/src/kit/style.ts
 * @description Styles for the text that a person reads at the terminal: colour when the terminal has it, and the same words when it does not.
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

/** Paints text for a terminal. With `enabled` false every function gives back its text, so that a pipe and a log have no escape codes. */
export interface Style {
  readonly enabled: boolean;
  bold(text: string): string;
  dim(text: string): string;
  red(text: string): string;
  green(text: string): string;
  yellow(text: string): string;
  cyan(text: string): string;
  /** The text with every style removed: for the width of a column. */
  plain(text: string): string;
}

const ESCAPE = String.fromCharCode(27);
// A code and the one that undoes it. Bold and dim share 22, and the colours share 39.
const CODES = {
  bold: [1, 22],
  dim: [2, 22],
  red: [31, 39],
  green: [32, 39],
  yellow: [33, 39],
  cyan: [36, 39],
} as const;

const SEQUENCE = new RegExp(`${ESCAPE}\\[[0-9;]*m`, 'g');

/** `enabled` comes from the terminal: `bin.ts` asks the stream, which follows NO_COLOR and FORCE_COLOR. */
export function createStyle(enabled: boolean): Style {
  const paint =
    (name: keyof typeof CODES) =>
    (text: string): string =>
      !enabled || text === '' ? text : `${ESCAPE}[${CODES[name][0]}m${text}${ESCAPE}[${CODES[name][1]}m`;
  return {
    enabled,
    bold: paint('bold'),
    dim: paint('dim'),
    red: paint('red'),
    green: paint('green'),
    yellow: paint('yellow'),
    cyan: paint('cyan'),
    plain: (text) => text.replace(SEQUENCE, ''),
  };
}
