/**
 * cms
 *
 * @file        apps/site/src/routes/$locale.forms.$kind.tsx
 * @description Serves the three localized public forms.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createFileRoute, notFound } from '@tanstack/react-router';
import { PublicForm, formKinds, formText } from '../forms.tsx';
import { supportedLocales } from '../locales.ts';

export const Route = createFileRoute('/$locale/forms/$kind')({
  loader: ({ params }) => {
    const kind = formKinds.find((kind) => kind === params.kind);
    if (kind === undefined || !supportedLocales.includes(params.locale)) throw notFound();
    return { kind, locale: params.locale };
  },
  head: ({ loaderData }) => ({ meta: loaderData === undefined ? [] : [{ title: formText(loaderData.locale)[loaderData.kind] }] }),
  headers: () => ({ 'cache-control': 'private, no-store' }),
  component: () => <PublicForm {...Route.useLoaderData()} />,
});
