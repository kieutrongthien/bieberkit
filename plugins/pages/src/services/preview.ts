/**
 * BieberKit
 *
 * @file        plugins/pages/src/services/preview.ts
 * @description Issues and reads short-lived signed publication previews.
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

import type { Content } from '@bieberkit/content';
import type { CoreEnv, ProjectLocales } from '@bieberkit/core';
import type { Database } from '@bieberkit/data/orm';
import { HttpError } from '@bieberkit/http';
import { previewToken, readPreviewToken } from '@bieberkit/site-kit';
import { Publication } from '../entities/publication.ts';
import { readDraft, servedLocaleOf } from './publication.ts';
import type { Draft } from './publication.ts';

function unavailable(): never {
  throw new HttpError(
    'PUBLICATION_PREVIEW_NOT_FOUND',
    404,
    'The preview is unavailable or expired.',
    'Open a new preview from the admin.',
  );
}

export async function issuePreview(
  db: Database,
  config: Pick<CoreEnv, 'SITE_URL' | 'SITE_REVALIDATE_SECRET'>,
  locales: ProjectLocales,
  id: string,
  language: unknown,
  content: Content,
): Promise<string> {
  const origin = config.SITE_URL;
  const secret = config.SITE_REVALIDATE_SECRET;
  if (origin === undefined || secret === undefined) {
    throw new HttpError(
      'PUBLICATION_PREVIEW_CONFIG',
      503,
      'Draft preview is not configured.',
      'Configure the public site URL and signing key.',
    );
  }
  const locale = servedLocaleOf(locales, language);
  await readDraft(db, id, locale, content);
  const token = await previewToken({ secret, subject: { entity: Publication.name, id, locale } });
  const url = new URL('/preview', origin);
  url.searchParams.set('token', token);
  return url.href;
}

export async function readPreview(
  db: Database,
  secret: string | undefined,
  token: unknown,
  content: Content,
): Promise<Draft & { readonly locale: string }> {
  if (secret === undefined || typeof token !== 'string') return unavailable();
  const subject = await readPreviewToken({ secret, token });
  if (subject?.entity !== Publication.name || subject.locale === undefined) return unavailable();
  const draft = await readDraft(db, subject.id, subject.locale, content);
  return { ...draft, locale: subject.locale };
}
