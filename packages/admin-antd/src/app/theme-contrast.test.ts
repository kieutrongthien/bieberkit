/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/app/theme-contrast.test.ts
 * @description Tests that the colors which Ant Design derives from the theme, as it draws them, read at level AA on the surfaces of the admin (UI-07).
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

import { compileAntdTheme, contrastRatio, DEFAULT_THEME } from '@bieberkit/tokens';
import { theme } from 'antd';
import { describe, expect, it } from 'vitest';

describe('UI-07 the colors as Ant Design draws them', () => {
  it.each(['light', 'dark'] as const)(
    'UI-07 the colored texts read on a card and on a floating box, in the %s palette',
    (mode) => {
      const compiled = compileAntdTheme(DEFAULT_THEME, mode);
      // The same derivation as the one of the `ConfigProvider` of the admin.
      const drawn = theme.getDesignToken({
        token: compiled.token,
        algorithm: mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
      });
      const poor: string[] = [];
      for (const surface of ['colorBgContainer', 'colorBgElevated'] as const) {
        for (const text of ['colorLink', 'colorPrimary', 'colorError', 'colorSuccess', 'colorWarning'] as const) {
          const ratio = contrastRatio(drawn[text], drawn[surface]);
          if (ratio < 4.5) poor.push(`${text} on ${surface}: ${ratio.toFixed(2)}`);
        }
      }
      expect(poor).toEqual([]);
    },
  );
});
