/**
 * BieberKit
 *
 * @file        packages/admin-core/src/look.ts
 * @description What a part of the admin may say about how it looks, over the config of the project: what an administrator set while the server runs (UI-06, UI-33).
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

import type { AdminClient } from './client.ts';
import { isLocale, LOCALES } from './i18n.ts';
import type { Locale } from './i18n.ts';
import { isConfigLogo, NAME_MAX, TAGLINE_MAX } from './settings.ts';

/** Only what was set is here: what is left out stays as the config of the project says. */
export interface Look {
  readonly name?: string;
  /** A path of the origin of the admin, or a picture in the address itself: the policy of the admin loads no other (UI-14). */
  readonly logo?: string;
  /** The logo for the dark appearance, held to the same rule as the logo. */
  readonly logoDark?: string;
  /** The icon of the tab of the browser, held to the same rule as the logo. */
  readonly favicon?: string;
  /** The sentence of the sign in, by language tag. */
  readonly tagline?: Readonly<Record<string, string>>;
  /** The language of a person who has chosen none. */
  readonly locale?: Locale;
  /** The main colour, `#rrggbb`. */
  readonly primary?: string;
  /** Light, dark, or as the system of the person asks, for one who has chosen none. */
  readonly mode?: 'light' | 'dark' | 'auto';
}

/** The default export of the `look` of a part. It is asked before the first screen, also when nobody is signed in. */
export type LookReader = (client: AdminClient) => Promise<Look>;

const COLOR = /^#[0-9a-f]{6}$/i;
/** A path of the origin: not `//host`, and not `/\host`, which a browser reads as one. */
const PATH = /^\/(?![/\\])[^\s\\]*$/;

const isLogo = (value: string): boolean => PATH.test(value) || isConfigLogo(value);

const LANGUAGE_TAG = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;

/** The sentences that are of a language tag and a fitting length; the rest is left out. */
function taglineOf(value: unknown): Readonly<Record<string, string>> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  const kept: [string, string][] = [];
  for (const [locale, said] of Object.entries(value)) {
    const text = typeof said === 'string' ? said.trim() : '';
    if (LANGUAGE_TAG.test(locale) && text !== '' && text.length <= TAGLINE_MAX) kept.push([locale, text]);
  }
  return Object.fromEntries(kept);
}

/** What is safe to draw of an answer that was read from the server. */
export function readLook(value: unknown): Look {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  const text = (key: string): string => {
    const found: unknown = Reflect.get(value, key);
    return typeof found === 'string' ? found.trim() : '';
  };
  const name = text('name');
  const logo = text('logo');
  const logoDark = text('logoDark');
  const favicon = text('favicon');
  const tagline = taglineOf(Reflect.get(value, 'tagline'));
  const locale = text('locale');
  const primary = text('primary');
  const mode = text('mode');
  return {
    ...(name === '' || name.length > NAME_MAX ? {} : { name }),
    ...(isLogo(logo) ? { logo } : {}),
    ...(isLogo(logoDark) ? { logoDark } : {}),
    ...(isLogo(favicon) ? { favicon } : {}),
    ...(Object.keys(tagline).length === 0 ? {} : { tagline }),
    ...(isLocale(locale, LOCALES) ? { locale } : {}),
    ...(COLOR.test(primary) ? { primary } : {}),
    ...(mode === 'light' || mode === 'dark' || mode === 'auto' ? { mode } : {}),
  };
}

/** One look of several: a later one wins, part by part. */
export function mergeLooks(looks: readonly Look[]): Look {
  const all: { -readonly [Key in keyof Look]: Look[Key] } = {};
  for (const look of looks) Object.assign(all, look);
  return all;
}
