<!--
  BieberKit

  @file        packages/tokens/CHANGELOG.md
  @description Release history generated from changesets for @bieberkit/tokens.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @generated   pnpm changeset version (license header normalized)
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# @bieberkit/tokens

## 1.2.0

No changes in this release.

## 1.1.0

No changes in this release.

## 1.0.0

No changes in this release.

## 0.7.2

No changes in this release.

## 0.7.1

No changes in this release.

## 0.7.0

No changes in this release.

## 0.6.1

No changes in this release.

## 0.6.0

No changes in this release.

## 0.5.0

### Minor Changes

- 422b1d1: The name, logo and language of the settings now change the admin: before, nothing read them. Two settings are added, the main color and light or dark, and the five are in the group `appearance`. Only a stored value changes anything, so a project keeps the look of its config until an administrator sets one; a language is used for a person who has chosen none. A part of the admin may say how it looks with the new slot `look`, `useRefreshLook()` asks again, and `themeWith` of `@bieberkit/tokens` puts a color and a mode into a theme. `initialLocale` takes the language that the admin is set to.

  For a project that exists: if you stored a value in `settings.site.name`, `.logo` or `.locale`, the admin shows it from now on.

- a6338b7: The default theme is light: `darkMode` is `light` when the config does not set it, where it was `auto`. **A project that sets no `darkMode` now opens light also where the system is dark; set `darkMode: 'auto'` to keep what it had.** `resolveMode` takes the choice of a person (`light`, `dark` or `system`), which wins over the default of the project, and `cssVariables` carries both palettes under `data-theme` in every mode.

### Patch Changes

- d350873: The light lines of the dark palette are those of the border of the theme. Ant Design derived them from the background, which drew the borders of tabs and the dividers in a bright blue.
- 5f3bda3: Links and the brand color read at level AA on a floating box of the dark palette, such as a popover: they read at 4.3:1 there. What floats is now only a little lighter than a card; its border and shadow set it apart.
- e7a90a8: The colors under the pointer and while pressed meet WCAG 2.2 AA. Ant Design derived them lighter than the color at rest in the light palette and darker in the dark one: the text of a hovered button read at 3.8:1, a hovered link at 2.2:1, and a pressed primary button in the dark at 3.3:1. `compileAntdTheme` now sets them, moved toward the text of the palette.
- 49616c9: In the light palette the boxes of a success, a warning, an error and a note have a pale tint of their color. Ant Design derived the one of a success from its deep green, which gave a muddy block on which the green text did not reach level AA (2.7 to 1), and the text of a warning stayed under it too (UI-07). A theme with colors of its own gets tints of them. Nothing in a project has to change.

## 0.4.1

No changes in this release.

## 0.4.0

### Minor Changes

- f651cd1: The admin has an identity and a new frame (UI-23, UI-24): a grouped menu whose chosen entry joins the page, a breadcrumb, a box that goes to a page (Ctrl or Cmd and K), a menu of the account, a new sign in and folder tabs, with Be Vietnam Pro bundled (ADR 0039). A project can set its name, logo and sentence, and the order of its menu, with the new `admin` key of `bieberkit.config.ts` (UI-33).

  The default theme changed. The theme has two new colors, `frame` and `accent`, and the default radius is 10. A theme that sets `colors.primary` and no `colors.frame` gets a frame that is a dark tone of it. A project that built its own adapter and makes a `Theme` or a `ThemeColors` by hand has to give the two new colors.

## 0.3.0

### Minor Changes

- ce6f7c3: The default brand colors are darker, so that white text on them and they on a white background read at level AA, and the dark palette has light tones of the same hues with dark text on a filled button. The compiler gives Ant Design a placeholder and a description that read, and `contrastRatio` and `mixColors` are exported. The admin has no violation of WCAG 2.2 AA in the screens that the browser tests open. A brand color that the config sets is still the brand color of both palettes.

- 42f5218: Brand tokens (UI-06, TOK-01 to TOK-03). `bieberkit.config.ts` takes a `theme` key (colors, dark palette, radius, spacing, fonts, dark mode), validated with every problem reported together. `@bieberkit/tokens` gives the defaults and the font stack for Latin, Vietnamese and Chinese, `parseTheme`, `compileAntdTheme`, `cssVariables` and `tailwindTheme`. The web role writes the theme into the admin page as data and CSS variables, and `@bieberkit/admin-antd` draws with it, following the system setting for `darkMode: 'auto'`.

## 0.2.0

No changes in this release.
