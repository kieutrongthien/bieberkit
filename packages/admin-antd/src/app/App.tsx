/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/app/App.tsx
 * @description The application of the admin: the client of the API, the query cache, and the routes (login, the lists and the forms of the entities) under /admin (UI-01, UI-02, UI-12).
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

import { backoffMs, createAdminClient, shouldRetry } from '@bieberkit/admin-core';
import type { Locale, Look } from '@bieberkit/admin-core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRootRoute, createRoute, createRouter, lazyRouteComponent, RouterProvider } from '@tanstack/react-router';
import { compileAntdTheme, cssVariables, readTheme, resolveMode, themeWith } from '@bieberkit/tokens';
import { App as AntApp, ConfigProvider, Empty, theme as antTheme } from 'antd';
import { FolderArt } from '../components/icons.tsx';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { ENGLISH_RESOURCES, initialLocale, LanguageContext, loadResources, saveLocale } from '../lib/language.tsx';
import type { Resources } from '../lib/language.tsx';
import type { JSX } from 'react';
import { ErrorBoundary, ErrorScreen, NotFoundScreen } from '../shell/ErrorScreens.tsx';
import { Gate } from '../shell/Gate.tsx';
import { AppearanceContext, saveAppearance, savedAppearance } from '../lib/appearance.ts';
import { loadLook, LookContext } from '../lib/look.ts';
import type { Appearance } from '../lib/appearance.ts';
import { adminBase } from '../lib/base.ts';
import { ClientContext } from '../lib/context.ts';
import { RealtimeProvider } from '../lib/realtime.tsx';
import { PluginPage } from '../screens/PluginPage.tsx';
import { RegistryContext, Slot } from '../slots/slots.tsx';
import type { Registry } from '../slots/slots.tsx';

/** Whether the system asks for the dark palette, kept up to date while the page is open. */
function useSystemDark(dark: MediaQueryList): boolean {
  const [prefers, setPrefers] = useState(dark.matches);
  useEffect(() => {
    const change = (event: MediaQueryListEvent): void => setPrefers(event.matches);
    dark.addEventListener('change', change);
    return () => dark.removeEventListener('change', change);
  }, [dark]);
  return prefers;
}

/** Puts the icon of the tab that an administrator set; without one the icon that the page came with comes back. */
function setFavicon(href: string | undefined): void {
  const links = [...document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]')];
  for (const link of links) {
    link.dataset['bkOriginal'] ??= link.getAttribute('href') ?? '';
    // A picture that is given by the administrator has no known type, so the one of the page is taken away with it.
    if (href === undefined) {
      link.setAttribute('href', link.dataset['bkOriginal']);
      continue;
    }
    link.setAttribute('href', href);
    link.removeAttribute('type');
  }
  if (links.length === 0 && href !== undefined) {
    const link = document.createElement('link');
    link.rel = 'icon';
    link.href = href;
    document.head.append(link);
  }
}

/**
 * The application, made when the page starts it: the client, the cache, the routes and the theme of this page. Nothing of it is made
 * when the module is read, so a build can read the module without a page.
 */
export function createApp(admin: Registry): () => JSX.Element {
  // Plugins with texts have them read with the language. Without them English is in the bundle and shows at once (UI-12).
  const translated = admin.parts.some((part) => part.messages !== undefined);
  const client = createAdminClient();
  // A read that failed is tried again as the retry policy says, with a wait that grows and is spread (UI-19).
  const queries = new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetry, retryDelay: (attempt) => backoffMs(attempt), refetchOnWindowFocus: false },
    },
  });

  const root = createRootRoute({ component: Gate });
  // Every screen is a chunk of its own, loaded when its route is opened (UI-12).
  const welcome = lazyRouteComponent(() => import('../screens/Welcome.tsx'), 'Welcome');
  const listScreen = lazyRouteComponent(() => import('../screens/ListScreen.tsx'), 'ListScreen');
  const formScreen = lazyRouteComponent(() => import('../screens/FormScreen.tsx'), 'FormScreen');
  const myAccount = lazyRouteComponent(() => import('../screens/MyAccount.tsx'), 'MyAccount');
  const index = createRoute({ getParentRoute: () => root, path: '/', component: welcome });
  // "My account", whose tabs the plugins give (UI-26). An address of one segment cannot be the list of an entity, which has two.
  const account = createRoute({ getParentRoute: () => root, path: 'account', component: myAccount });
  // The pages that plugins add, with a session and without one (UI-35). Each is one segment, which no list of an entity is.
  const pluginPages = [
    ...admin.pages.map((page) =>
      createRoute({
        getParentRoute: () => root,
        path: page.path.slice(1),
        component: () => <PluginPage page={page} />,
      }),
    ),
    ...admin.publicPages.map((page) =>
      createRoute({
        getParentRoute: () => root,
        path: page.path.slice(1),
        component: () => <Slot name={`${page.plugin}${page.path}`} load={page.load} />,
      }),
    ),
  ];
  const list = createRoute({ getParentRoute: () => root, path: '$module/$resource', component: listScreen });
  const create = createRoute({ getParentRoute: () => root, path: '$module/$resource/new', component: formScreen });
  const edit = createRoute({ getParentRoute: () => root, path: '$module/$resource/$id', component: formScreen });

  /**
   * Where the server serves the application: it writes the path in a meta element of the page (`/admin`, `/panel`, or empty for the root
   * of a host), so that one build runs at any address (UI-14).
   */
  const served = adminBase();

  const router = createRouter({
    routeTree: root.addChildren([index, account, ...pluginPages, list, create, edit]),
    basepath: served === '' ? '/' : served,
    defaultPreload: 'intent',
    // Each route has its own boundary with a retry, so one screen that fails does not take the frame with it (UI-19).
    defaultErrorComponent: ({ error, reset }) => <ErrorScreen error={error} reset={reset} />,
    // An address that no route has is told in the language of the admin, with a way back.
    defaultNotFoundComponent: NotFoundScreen,
  });

  /** The brand tokens that the server wrote in the page from `theme` of the config (UI-06, TOK-02). */
  const brand = readTheme(document.querySelector('meta[name="bk-theme"]')?.getAttribute('content'));
  // The server writes the variables in the page. A page without them, such as the one of `vite dev`, gets those of the theme it read.
  if (document.getElementById('bk-theme') === null) {
    const style = document.createElement('style');
    style.id = 'bk-theme';
    style.textContent = cssVariables(brand);
    document.head.prepend(style);
  }
  const dark = window.matchMedia('(prefers-color-scheme: dark)');
  const title = document.title;
  // A part may say how the admin looks, which is asked before the first screen (UI-35).
  const looked = admin.parts.some((part) => part.look !== undefined);

  return function App(): JSX.Element {
    const [choice, setChoice] = useState(savedAppearance);
    const [look, setLook] = useState<Look | undefined>(looked ? undefined : {});
    const refresh = useCallback(async (): Promise<void> => setLook(await loadLook(admin.parts, client)), []);
    useEffect(() => {
      if (looked) void refresh();
    }, [refresh]);
    const themed = themeWith(brand, { primary: look?.primary, darkMode: look?.mode });
    useLayoutEffect(() => {
      if (look === undefined) return;
      const style = document.getElementById('bk-theme');
      if (style !== null) style.textContent = cssVariables(themed);
      document.title = look.name ?? title;
      setFavicon(look.favicon);
    }, [look]);
    const mode = resolveMode(themed, choice, useSystemDark(dark));
    // The CSS variables follow `data-theme`, and the parts that the browser draws itself, such as the picker of a date, follow too.
    useLayoutEffect(() => {
      document.documentElement.dataset['theme'] = mode;
      document.documentElement.style.colorScheme = mode;
    }, [mode]);
    const appearance: Appearance = {
      current: choice ?? (themed.darkMode === 'auto' ? 'system' : themed.darkMode),
      mode,
      choose: (next) => {
        saveAppearance(next);
        setChoice(next);
      },
    };
    // English is in the bundle and shows at once. Another language is read first, and the screen waits for it, so that it does not flash in English (UI-12).
    const [resources, setResources] = useState<Resources | undefined>(() => {
      return !looked && initialLocale() === 'en' && !translated ? ENGLISH_RESOURCES : undefined;
    });
    const show = (next: Locale): void => {
      // A chunk that is gone (a deploy) or a network that failed: the language that is on the screen stays, or English when none is.
      loadResources(next, admin.parts).then(setResources, async () => {
        const english = await loadResources('en', admin.parts).catch(() => ENGLISH_RESOURCES);
        setResources((now) => now ?? english);
      });
    };
    const change = (next: Locale): void => {
      saveLocale(next);
      show(next);
    };
    // Only a choice of the person is kept, so that the language that the admin is set to holds for who has chosen none.
    useEffect(() => {
      if (look === undefined) return;
      const next = initialLocale(look.locale);
      if (resources?.locale !== next) show(next);
    }, [look]);
    useEffect(() => {
      if (resources !== undefined) document.documentElement.lang = resources.locale;
    }, [resources]);
    const compiled = compileAntdTheme(themed, mode);
    if (look === undefined || resources === undefined) return <div aria-busy="true" />;
    const { locale, dictionary, texts, antd } = resources;
    return (
      <ConfigProvider
        locale={antd}
        // Ant Design puts a space between the two characters of a Chinese button, as in "删 除". The name that a screen reader
        // says has none, so the two would not be the same text.
        button={{ autoInsertSpace: false }}
        // Where Ant Design has nothing to show, the admin shows its empty folder (UI-23).
        renderEmpty={() => <Empty image={<FolderArt />} />}
        theme={{
          token: compiled.token,
          algorithm: compiled.algorithm === 'dark' ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm,
        }}
      >
        <AntApp>
          <LookContext.Provider value={{ look, refresh }}>
            <AppearanceContext.Provider value={appearance}>
              <LanguageContext.Provider value={{ locale, dictionary, texts, setLocale: change }}>
                <ClientContext.Provider value={client}>
                  <QueryClientProvider client={queries}>
                    <RealtimeProvider>
                      <RegistryContext.Provider value={admin}>
                        <ErrorBoundary>
                          <RouterProvider router={router} />
                        </ErrorBoundary>
                      </RegistryContext.Provider>
                    </RealtimeProvider>
                  </QueryClientProvider>
                </ClientContext.Provider>
              </LanguageContext.Provider>
            </AppearanceContext.Provider>
          </LookContext.Provider>
        </AntApp>
      </ConfigProvider>
    );
  };
}
