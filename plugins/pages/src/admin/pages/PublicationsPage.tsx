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

import { useAdminSearch, useLanguage } from '@bieberkit/admin-antd';
import type { JSX } from 'react';
import { PublicationEditor } from '../components/PublicationEditor.tsx';
import { PublicationList } from '../components/PublicationList.tsx';
import { languageTag } from '../lib/publications.ts';

export default function PublicationsPage(): JSX.Element {
  const search = useAdminSearch();
  const language = useLanguage();
  const locale = languageTag(search['locale']) ?? language.locale;
  const id = search['publication'];
  if (id === undefined || id === '') return <PublicationList search={search} locale={locale} />;
  return <PublicationEditor key={id + '/' + locale} id={id} locale={locale} search={search} />;
}
