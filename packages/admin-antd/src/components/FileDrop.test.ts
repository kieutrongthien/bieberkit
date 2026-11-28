/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/FileDrop.test.ts
 * @description Tests of the area that takes files by dropping or choosing them (UI-38, UI-40).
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

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FileDrop } from './FileDrop.tsx';

const draw = (extra: { accept?: string; multiple?: boolean; hint?: string } = {}): string =>
  renderToStaticMarkup(
    createElement(FileDrop, { label: 'Drop a file here', choose: 'Choose a file', onFiles: () => undefined, ...extra }),
  );

describe('UI-38 an area that takes files', () => {
  it('UI-40 is a file input that a keyboard and a screen reader reach by its name', () => {
    const markup = draw();
    expect(markup).toContain('Drop a file here');
    expect(markup).toMatch(/<input type="file"[^>]*aria-label="Choose a file"/);
    // The word on the button is for the eye only, so that it is not said twice.
    expect(markup).toMatch(/aria-hidden="true">Choose a file</);
    expect(markup).not.toContain('multiple');
  });

  it('UI-40 takes the types and the number of files that it is told, and says its limits in words', () => {
    const markup = draw({ accept: '.json', multiple: true, hint: 'At most 1 MB' });
    expect(markup).toContain('accept=".json"');
    expect(markup).toContain('multiple=""');
    expect(markup).toContain('At most 1 MB');
  });
});
