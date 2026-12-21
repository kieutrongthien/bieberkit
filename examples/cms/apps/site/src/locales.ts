/**
 * cms
 *
 * @file        apps/site/src/locales.ts
 * @description Lists the locales served by the public site.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

export const defaultLocale = "en";
export const supportedLocales: readonly string[] = ["en"];

export function localeForPath(pathname: string): string {
  const prefix = pathname.split('/')[1];
  return prefix !== undefined && supportedLocales.includes(prefix) ? prefix : defaultLocale;
}
