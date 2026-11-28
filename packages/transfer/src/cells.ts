/**
 * BieberKit
 *
 * @file        packages/transfer/src/cells.ts
 * @description What a value becomes in a cell of a file, in any format, with the escaping of formulas (IO-04).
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

/** A text that begins like this is run as a formula by a spreadsheet. */
const FORMULA = /^[=+\-@\t\r]/;

/** A number written as text, which a spreadsheet reads as that number and never as a formula. */
const NUMBER = /^-?\d+(?:\.\d+)?$/;

const isMoney = (value: object): value is { amount: unknown; currency: string } =>
  'amount' in value && 'currency' in value && typeof value.currency === 'string';

/**
 * The text of a cell as it is written, which a spreadsheet does not run. The character of code zero, which no file holds, is left out
 * first, so that it hides nothing from the check.
 */
export function safe(text: string): string {
  const held = text.replaceAll('\u0000', '');
  return FORMULA.test(held) ? `'${held}` : held;
}

/** The text of a value. A number is written as it is, so that `-5` stays a number; a text is escaped. */
export function textOf(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return safe(value);
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return safe(value.map((item) => String(item)).join(', '));
  if (typeof value === 'object' && isMoney(value)) {
    const amount = String(value.amount);
    const text = `${amount} ${value.currency}`;
    // Any object may have these two names, so only a real amount may begin the cell with a minus.
    return NUMBER.test(amount) ? text : safe(text);
  }
  return typeof value === 'object' ? JSON.stringify(value) : '';
}
