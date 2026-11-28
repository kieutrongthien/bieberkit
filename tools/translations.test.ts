/**
 * BieberKit
 *
 * @file        tools/translations.test.ts
 * @description A guard: the texts of the framework and the base plugins write one thing one way, so that two screens never name it differently and the name that a screen reader says is the text that is seen (UI-05, UI-06).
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

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');

/**
 * A syllable that ends in `oa`, `oe` or `uy` carries its tone on the first of the two vowels, as in "Xóa", "khỏe" and "tùy". This
 * is the placement that most software uses. After `q` the `u` belongs to the consonant, so "quý" stays as it is, and so does a
 * syllable that goes on, such as "toán" or "hoàn".
 */
const OTHER_PLACEMENT = /\p{L}*(?<!q)(?:o[áàảãạéèẻẽẹ]|u[ýỳỷỹỵ])(?![\p{L}\p{M}])/giu;

const sources = (): string[] =>
  ['packages', 'plugins'].flatMap((group) =>
    readdirSync(join(ROOT, group))
      .flatMap((name) => {
        try {
          return readdirSync(join(ROOT, group, name, 'src'), { recursive: true, encoding: 'utf8' }).map((file) =>
            join(group, name, 'src', file),
          );
        } catch {
          return [];
        }
      })
      .filter((file) => /\.tsx?$/.test(file)),
  );

describe('UI-05 the Vietnamese texts', () => {
  it('UI-05 finds the sources that it guards', () => {
    expect(sources()).toEqual(expect.arrayContaining(['packages/admin-core/src/messages/vi.ts']));
  });

  it('UI-05 write the tone mark in one place', () => {
    const found = sources().flatMap((file) =>
      [...readFileSync(join(ROOT, file), 'utf8').normalize('NFC').matchAll(OTHER_PLACEMENT)].map(
        (match) => `${file}: ${match[0]}`,
      ),
    );
    expect(found).toEqual([]);
  });
});

describe('UI-05 the names that the translations give', () => {
  /** What was written next to the name that is used, and the name that is used. */
  const OTHER_NAMES: readonly (readonly [other: RegExp, used: string])[] = [
    [/双重验证|二次验证|双因素/g, '两步验证'],
    [/[Nn]hật ký hoạt động/g, 'nhật ký kiểm toán'],
  ];

  it.each(OTHER_NAMES)('UI-05 do not write %s next to %s', (other) => {
    const found = sources().flatMap((file) =>
      [...readFileSync(join(ROOT, file), 'utf8').matchAll(other)].map((match) => `${file}: ${match[0]}`),
    );
    expect(found).toEqual([]);
  });
});
