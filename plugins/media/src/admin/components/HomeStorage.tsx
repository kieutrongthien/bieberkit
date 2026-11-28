/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/HomeStorage.tsx
 * @description The block of the home page of the media library: how much space the files take, of the quota when there is one (UI-24, MED-07).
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

import { AdminLink, Refusal, useLanguage, useText } from '@bieberkit/admin-antd';
import { useQuery } from '@tanstack/react-query';
import { Progress, Skeleton } from 'antd';
import type { JSX } from 'react';
import { sizeText } from '../lib/rules.ts';
import { useLibraryApi } from '../lib/useLibrary.ts';

export function HomeStorage(): JSX.Element {
  const t = useText();
  const { locale } = useLanguage();
  const api = useLibraryApi();
  const limits = useQuery({ queryKey: ['media', 'limits'], queryFn: () => api.limits() });
  if (limits.isPending) return <Skeleton active paragraph={{ rows: 2 }} />;
  if (limits.isError) return <Refusal error={limits.error} />;
  const { usedBytes, quotaBytes } = limits.data;
  return (
    <>
      <dl className="bk-home-numbers">
        <div>
          <dt>{t('media.home.used')}</dt>
          <dd>{sizeText(usedBytes, locale)}</dd>
        </div>
        {quotaBytes === null ? null : (
          <div>
            <dt>{t('media.home.quota')}</dt>
            <dd>{sizeText(quotaBytes, locale)}</dd>
          </div>
        )}
      </dl>
      {quotaBytes === null || quotaBytes === 0 ? null : (
        <Progress
          percent={Math.min(100, Math.round((usedBytes / quotaBytes) * 100))}
          aria-label={t('media.home.share')}
        />
      )}
      <p>
        <AdminLink to="/media">{t('media.home.open')}</AdminLink>
      </p>
    </>
  );
}
