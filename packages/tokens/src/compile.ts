/**
 * BieberKit
 *
 * @file        packages/tokens/src/compile.ts
 * @description Compiles the theme into what each surface reads: an Ant Design theme for the admin, CSS variables and a Tailwind theme for the site (TOK-02).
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

import { COLOR_KEYS } from './theme.ts';
import { mixColors } from './contrast.ts';
import { chromeOf } from './chrome.ts';
import type { Chrome } from './chrome.ts';
import type { Theme, ThemeColors } from './theme.ts';

/** The tokens of an Ant Design `ConfigProvider` theme. The adapter turns `algorithm` into the algorithm of the library. */
export interface AntdTheme {
  readonly algorithm: 'default' | 'dark';
  readonly token: Readonly<Record<string, string | number>>;
}

/**
 * The colors under the pointer and while pressed. Ant Design makes them lighter than the color at rest in the light and darker in
 * the dark, so their text falls under level AA (UI-07). Here both move toward the text of the palette, which only adds contrast.
 */
function stateColors(colors: ThemeColors): Record<string, string> {
  const hover = (color: string): string => mixColors(color, colors.text, 0.85);
  const active = (color: string): string => mixColors(color, colors.text, 0.7);
  const roles = {
    Primary: colors.primary,
    Success: colors.success,
    Warning: colors.warning,
    Error: colors.danger,
    Info: colors.info,
  };
  const tokens: Record<string, string> = {
    colorLinkHover: hover(colors.primary),
    colorLinkActive: active(colors.primary),
  };
  for (const [role, color] of Object.entries(roles)) {
    tokens[`color${role}Hover`] = hover(color);
    tokens[`color${role}Active`] = active(color);
    tokens[`color${role}TextHover`] = hover(color);
    tokens[`color${role}TextActive`] = active(color);
  }
  return tokens;
}

/**
 * The backgrounds and borders of the boxes of a state, in the light palette: a pale tint of its color. Ant Design derives them from
 * the color itself, and a deep one, which a text needs to read, gives a muddy block on which that text does not read (UI-07).
 */
function stateSurfaces(colors: ThemeColors): Record<string, string> {
  const tokens: Record<string, string> = {};
  const roles = { Success: colors.success, Warning: colors.warning, Error: colors.danger, Info: colors.info };
  for (const [role, color] of Object.entries(roles)) {
    tokens[`color${role}Bg`] = mixColors(color, colors.background, 0.08);
    tokens[`color${role}Border`] = mixColors(color, colors.background, 0.35);
  }
  return tokens;
}

export function compileAntdTheme(theme: Theme, mode: 'light' | 'dark'): AntdTheme {
  const colors = mode === 'dark' ? theme.dark : theme.colors;
  return {
    algorithm: mode === 'dark' ? 'dark' : 'default',
    token: {
      colorPrimary: colors.primary,
      colorSuccess: colors.success,
      colorWarning: colors.warning,
      colorError: colors.danger,
      colorInfo: colors.info,
      ...stateColors(colors),
      ...(mode === 'dark' ? {} : stateSurfaces(colors)),
      colorBgBase: colors.background,
      colorBgLayout: colors.surface,
      // Ant Design derives its surfaces from the base, which turns a tinted dark background into a bright blue. A card is the
      // background of the theme, and in the dark what floats over it is a little lighter (UI-23). Only a little: the colored texts
      // that Ant Design derives still read at level AA on it (UI-07).
      colorBgContainer: colors.background,
      colorBgElevated: mode === 'dark' ? mixColors(colors.text, colors.background, 0.02) : colors.background,
      colorTextBase: colors.text,
      // The text of a button that is filled with the brand color: the light tone of a dark palette carries dark text.
      ...(mode === 'dark' ? { colorTextLightSolid: colors.background } : {}),
      // Ant Design draws a placeholder, a description and the label of a list of facts at a quarter to two thirds of the text, which does not read at level AA (UI-07).
      colorTextPlaceholder: mixColors(colors.text, colors.background, 0.65),
      colorTextDescription: mixColors(colors.text, colors.background, 0.7),
      colorTextTertiary: mixColors(colors.text, colors.background, 0.7),
      colorTextSecondary: mixColors(colors.text, colors.background, 0.8),
      colorBorder: colors.border,
      // The lighter lines: in the dark Ant Design derives them from the background, which turns them bright blue (UI-23).
      colorBorderSecondary: mixColors(colors.border, colors.background, 0.7),
      colorSplit: mixColors(colors.border, colors.background, 0.7),
      borderRadius: theme.radius,
      sizeUnit: theme.spacing,
      fontFamily: theme.fonts.sans,
      fontFamilyCode: theme.fonts.mono,
    },
  };
}

const CHROME_NAMES: Readonly<Record<keyof Chrome, string>> = {
  frameStrong: 'frame-strong',
  frameText: 'frame-text',
  frameMuted: 'frame-muted',
  frameRaised: 'frame-raised',
  tint: 'tint',
  ink: 'ink',
};

const colorLines = (colors: ThemeColors, indent: string): string[] => {
  const chrome = chromeOf(colors);
  return [
    ...COLOR_KEYS.map((key) => `${indent}--bk-color-${key}: ${colors[key]};`),
    // The derived colors change with the palette, so they are written in the same blocks (UI-23).
    ...Object.entries(CHROME_NAMES).map(
      ([key, name]) => `${indent}--bk-chrome-${name}: ${String(Reflect.get(chrome, key))};`,
    ),
  ];
};

const block = (selector: string, lines: readonly string[]): string => `${selector} {\n${lines.join('\n')}\n}`;

/**
 * The CSS variables of the theme. The `:root` has the palette of the mode of the project, and `data-theme="light"` or `"dark"` takes
 * that palette whatever the mode is, so that the choice of a person can be drawn (UI-06). For `auto` the dark palette also follows
 * the system setting unless `data-theme="light"` says otherwise.
 */
export function cssVariables(theme: Theme): string {
  const shared = [
    `  --bk-radius: ${theme.radius}px;`,
    `  --bk-spacing: ${theme.spacing}px;`,
    `  --bk-font-sans: ${theme.fonts.sans};`,
    `  --bk-font-mono: ${theme.fonts.mono};`,
  ];
  const palette = theme.darkMode === 'dark' ? theme.dark : theme.colors;
  const parts = [
    block(':root', [...colorLines(palette, '  '), ...shared]),
    block(':root[data-theme="light"]', colorLines(theme.colors, '  ')),
    block(':root[data-theme="dark"]', colorLines(theme.dark, '  ')),
  ];
  if (theme.darkMode === 'auto') {
    parts.push(
      `@media (prefers-color-scheme: dark) {\n${block('  :root:not([data-theme="light"])', colorLines(theme.dark, '    '))}\n}`,
    );
  }
  return `${parts.join('\n')}\n`;
}

/** A Tailwind theme that points at the CSS variables, so the site and the admin change together (TOK-02). */
// The theme is a parameter so that a later token that is not a variable of the CSS can be written here; today every value is a variable.
export function tailwindTheme(_theme: Theme): string {
  const colors = COLOR_KEYS.map((key) => `  --color-${key}: var(--bk-color-${key});`);
  return `${[
    '@theme {',
    ...colors,
    '  --radius: var(--bk-radius);',
    '  --spacing: var(--bk-spacing);',
    '  --font-sans: var(--bk-font-sans);',
    '  --font-mono: var(--bk-font-mono);',
    '}',
  ].join('\n')}\n`;
}
