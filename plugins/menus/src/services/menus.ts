/**
 * BieberKit
 *
 * @file        plugins/menus/src/services/menus.ts
 * @description Validates, seeds and composes ordered links for the localized main menu.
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

import { uuid7 } from '@bieberkit/data';
import { runInTransaction, runInUnitOfWork } from '@bieberkit/data/orm';
import type { Database } from '@bieberkit/data/orm';
import { defineFragment, HttpError, purgeSite } from '@bieberkit/http';
import type { Fragment } from '@bieberkit/http';
import { Menu } from '../entities/menu.ts';

export const MAX_MENU_ITEMS: number = 24;
export const MAX_MENU_LABEL: number = 120;
export const MAX_MENU_HREF: number = 2048;
const MAIN = 'main';
const MENU_TAG = 'menus:main';
const SITE_ORIGIN = 'https://menu.invalid';

export type MenuItem = { readonly label: string; readonly href: string };

type EntityManager = Parameters<Parameters<typeof runInUnitOfWork>[1]>[0];
const tableOf = (em: EntityManager) => em.getMetadata().getByClassName(Menu.name).class;

function invalid(): never {
  throw new HttpError(
    'MENU_INVALID',
    400,
    'Enter a valid locale and labeled links within this site.',
    'Start each destination with a single slash and keep each label under 120 characters.',
  );
}

function localeOf(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 32) return undefined;
  try {
    return Intl.getCanonicalLocales(value)[0];
  } catch {
    return undefined;
  }
}

function destination(value: unknown): string | undefined {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.length > MAX_MENU_HREF ||
    /[\p{Cc}\\\s]/u.test(value)
  )
    return undefined;
  const url = URL.parse(value, SITE_ORIGIN);
  if (url?.origin !== SITE_ORIGIN || url.pathname.startsWith('//') || /%(?:2f|5c)/i.test(url.pathname))
    return undefined;
  try {
    if (/\p{Cc}/u.test(decodeURIComponent(url.pathname))) return undefined;
    const href = url.pathname + url.search + url.hash;
    return href.length <= MAX_MENU_HREF ? href : undefined;
  } catch {
    return undefined;
  }
}

function readItems(value: unknown): readonly MenuItem[] | undefined {
  if (!Array.isArray(value) || value.length > MAX_MENU_ITEMS) return undefined;
  const items: MenuItem[] = [];
  for (const item of value as unknown[]) {
    if (typeof item !== 'object' || item === null || !('label' in item) || !('href' in item)) return undefined;
    const label = typeof item.label === 'string' ? item.label.trim() : '';
    const href = destination(item.href);
    if (label === '' || label.length > MAX_MENU_LABEL || /\p{Cc}/u.test(label) || href === undefined) return undefined;
    items.push({ label, href });
  }
  return items;
}

async function readMainMenu(db: Database, locale: string): Promise<readonly MenuItem[]> {
  return runInUnitOfWork(db, async (em) => {
    const row = await em.findOne(tableOf(em), { group: MAIN, locale });
    if (typeof row?.['items'] !== 'string') return [];
    try {
      return readItems(JSON.parse(row['items'])) ?? [];
    } catch {
      return [];
    }
  });
}

export async function getMainMenu(db: Database, language: unknown): Promise<readonly MenuItem[]> {
  const locale = localeOf(language);
  return locale === undefined ? invalid() : readMainMenu(db, locale);
}

export async function saveMainMenu(db: Database, language: unknown, input: unknown): Promise<readonly MenuItem[]> {
  const locale = localeOf(language);
  const items = readItems(input);
  if (locale === undefined || items === undefined) return invalid();
  return runInTransaction(db, async (em) => {
    await em.upsert(
      tableOf(em),
      { group: MAIN, locale, items: JSON.stringify(items), updatedAt: new Date() },
      { onConflictFields: ['group', 'locale'], onConflictMergeFields: ['items', 'updatedAt'] },
    );
    purgeSite(em, [MENU_TAG]);
    await em.flush();
    return items;
  });
}

/** Creates a locale's main menu if it does not exist, including when several seeds run together. */
export async function seedMainMenu(db: Database, language: string, input: readonly MenuItem[]): Promise<void> {
  const locale = localeOf(language);
  const items = readItems(input);
  if (locale === undefined || items === undefined) return invalid();
  await runInTransaction(db, async (em) => {
    const id = uuid7();
    const stored = await em.upsert(
      tableOf(em),
      { id, group: MAIN, locale, items: JSON.stringify(items), updatedAt: new Date() },
      { onConflictFields: ['group', 'locale'], onConflictAction: 'ignore' },
    );
    if (stored['id'] === id) {
      purgeSite(em, [MENU_TAG]);
      await em.flush();
    }
  });
}

export const mainMenu: Fragment = defineFragment({
  name: 'menus.main',
  on: 'page',
  tags: () => [MENU_TAG],
  load: async ({ locale }, { database }) => {
    const language = localeOf(locale ?? 'en');
    return language === undefined ? [] : readMainMenu(database, language);
  },
});
