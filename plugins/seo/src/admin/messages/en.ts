/**
 * BieberKit
 *
 * @file        plugins/seo/src/admin/messages/en.ts
 * @description Defines en messages for the seo admin screen.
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

import type { Texts } from '@bieberkit/admin-core';

export const en: Texts = {
  'seo.title': 'Search metadata',
  'seo.locale': 'Content language',
  'seo.slug': 'Published slug',
  'seo.load': 'Load metadata',
  'seo.metaTitle': 'Search title',
  'seo.description': 'Description',
  'seo.canonical': 'Canonical URL',
  'seo.image': 'Social image URL',
  'seo.robots': 'Search indexing',
  'seo.index': 'Index',
  'seo.noindex': 'No index',
  'seo.automatic': 'Use site default',
  'seo.save': 'Save metadata',
  'seo.saved': 'Metadata saved',
  'seo.retry': 'Try again',
  'seo.codes.module.seo': 'Search metadata',
  'seo.codes.permission.seo.manage': 'Manage published search metadata',
  'seo.codes.permission.seo.read': 'Read published search metadata',
  'seo.help': 'Help readers find your published pages and choose how they appear in search.',
  'seo.selectTitle': 'Choose published content',
  'seo.selectHelp': 'Choose a content language, then search for a published page or article.',
  'seo.choose': 'Published content',
  'seo.loading': 'Loading…',
  'seo.noPublished': 'No published content matches. Publish a page or article first.',
  'seo.changeLanguage': 'Use this language',
  'seo.manual': 'Enter a published path manually',
  'seo.searchTitle': 'Search appearance',
  'seo.searchHelp': 'A clear title and description help readers decide whether to open the page.',
  'seo.titleHelp': 'Leave blank to use the page title.',
  'seo.descriptionHelp': 'Write a short, useful summary of the page.',
  'seo.preview': 'Search result preview',
  'seo.previewTitle': 'Your page title',
  'seo.previewDescription': 'Your description will appear here. Search engines may choose different text.',
  'seo.social': 'Social sharing',
  'seo.socialHelp': 'Choose the image used when someone shares this page.',
  'seo.advanced': 'Advanced settings',
  'seo.advancedHelp': 'Use the site defaults unless this page needs a different canonical address or indexing rule.',
  'seo.listFailed': 'Published content could not be loaded. Try again.',
  'seo.missing': 'Published page not found',
  'seo.missingHelp':
    'Check the content language and address, or publish this translation before editing its search metadata.',
};
