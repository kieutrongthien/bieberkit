/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/components/PublicationEditor.tsx
 * @description Loads one publication and keeps its selected translation in the URL.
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

import { PageHeader, Refusal, useAdminClient, useAdminNavigate, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Button, Skeleton } from 'antd';
import { useEffect, useState } from 'react';
import type { JSX } from 'react';
import { draftsApi, publicationsKey, readPublication } from '../lib/publications.ts';
import type { Locales } from '../lib/publications.ts';
import { DraftForm } from './DraftForm.tsx';
import { PublicationStatus } from './PublicationList.tsx';

export function PublicationEditor(props: {
  readonly id: string;
  readonly locale: string;
  readonly locales: Locales;
  readonly search: Readonly<Record<string, string>>;
}): JSX.Element {
  const { id, locale, locales, search } = props;
  const client = useAdminClient();
  const t = useText();
  const navigate = useAdminNavigate();
  const listSearch = { ...search };
  delete listSearch['publication'];
  delete listSearch['listLocale'];
  const previous = search['listLocale'];
  if (previous === '') delete listSearch['locale'];
  else if (previous !== undefined) listSearch['locale'] = previous;

  const summary = useQuery({
    queryKey: [...publicationsKey, 'summary', id, locale],
    queryFn: () => readPublication(client, id, locale),
  });
  const draft = useQuery({
    queryKey: [...publicationsKey, 'draft', id, locale],
    queryFn: () => draftsApi(client, id, locale).get(),
    enabled: summary.data !== undefined,
  });
  // A cached draft may predate an edit in another session. Initialize the form once from the entry reads.
  const [ready, setReady] = useState(false);
  const fresh = summary.isSuccess && summary.isFetchedAfterMount && draft.isSuccess && draft.isFetchedAfterMount;
  useEffect(() => {
    if (fresh) setReady(true);
  }, [fresh]);
  const error = summary.error ?? draft.error;
  const status = summary.data?.status;
  const title = draft.data?.title ?? summary.data?.title ?? t('pages.untitled');
  return (
    <>
      <PageHeader
        title={title}
        description={t('pages.editHelp', { locale })}
        back={{ to: '/publications', search: listSearch, label: t('pages.all') }}
        badge={status === undefined ? undefined : <PublicationStatus status={status} />}
      />
      {error === null ? null : (
        <div className="bk-sheet">
          <Refusal error={error} title={t('pages.loadFailed')} />
          <Button onClick={() => void (summary.isError ? summary.refetch() : draft.refetch())}>
            {t('pages.retry')}
          </Button>
        </div>
      )}
      {!ready && error === null ? <Skeleton active /> : null}
      {!ready || draft.data === undefined || summary.data === undefined ? null : (
        <DraftForm
          id={id}
          locale={locale}
          locales={locales.supported}
          initial={draft.data}
          article={summary.data.kind === 'article'}
          changeLocale={(language) => {
            if (language === locale) return;
            navigate('/publications', {
              search: { ...search, locale: language, listLocale: search['listLocale'] ?? search['locale'] ?? '' },
            });
          }}
        />
      )}
    </>
  );
}
