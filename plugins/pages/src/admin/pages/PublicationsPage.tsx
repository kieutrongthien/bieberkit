/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/pages/PublicationsPage.tsx
 * @description Opens the editorial list or a publication using the admin URL.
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

import { Refusal, useAdminClient, useAdminSearch, useLanguage, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Skeleton } from 'antd';
import type { JSX } from 'react';
import { PublicationEditor } from '../components/PublicationEditor.tsx';
import { PublicationList } from '../components/PublicationList.tsx';
import { chooseLocale, localesKey, readLocales, unservedLocale } from '../lib/publications.ts';

export default function PublicationsPage(): JSX.Element {
  const search = useAdminSearch();
  const language = useLanguage();
  const client = useAdminClient();
  const t = useText();
  // The site serves a fixed list of languages. Content in any other would be refused, so the screen only works in these.
  const served = useQuery({ queryKey: localesKey, queryFn: () => readLocales(client) });
  if (served.isError) {
    return (
      <div className="bk-sheet">
        <Refusal error={served.error} title={t('pages.loadFailed')} />
        <Button onClick={() => void served.refetch()}>{t('pages.retry')}</Button>
      </div>
    );
  }
  const locales = served.data;
  if (locales === undefined) {
    return served.isPending ? (
      <Skeleton active />
    ) : (
      <Refusal error={new Error(t('pages.noLanguages'))} title={t('pages.loadFailed')} />
    );
  }
  const locale = chooseLocale(search['locale'], language.locale, locales);
  const id = search['publication'];
  const unserved = unservedLocale(search['locale'], locales);
  return (
    <>
      {unserved === undefined ? null : (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message={t('pages.unservedLanguage', { locale: unserved, shown: locale })}
          description={t('pages.unservedLanguageHelp')}
        />
      )}
      {id === undefined || id === '' ? (
        <PublicationList search={search} locale={locale} locales={locales} />
      ) : (
        <PublicationEditor key={id + '/' + locale} id={id} locale={locale} locales={locales} search={search} />
      )}
    </>
  );
}
