/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/messages/en.ts
 * @description Labels for the pages admin screen in en.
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

import { organizationTexts } from './organization.ts';

export const en: Texts = {
  ...organizationTexts.en,
  'pages.title': 'Publications',
  'pages.page': 'Page',
  'pages.article': 'Article',
  'pages.createPage': 'New page',
  'pages.createArticle': 'New article',
  'pages.name': 'Title',
  'pages.locale': 'Locale',
  'pages.slug': 'Public address',
  'pages.excerpt': 'Summary',
  'pages.content': 'Content',
  'pages.load': 'Load translation',
  'pages.save': 'Save draft',
  'pages.discard': 'Discard changes',
  'pages.publish': 'Publish',
  'pages.preview': 'Create preview link',
  'pages.openPreview': 'Open preview',
  'pages.empty': 'No publications',
  'pages.untitled': 'Untitled',
  'pages.saved': 'Draft saved',
  'pages.published': 'Published',
  'pages.edit': 'Edit',
  'pages.choose': 'Choose a publication',
  'pages.retry': 'Try again',
  'pages.codes.module.pages': 'Publications',
  'pages.codes.module.categories': 'Categories',
  'pages.codes.module.tags': 'Tags',
  'pages.codes.permission.pages.read': 'Read publications',
  'pages.codes.permission.pages.manage': 'Edit publications',
  'pages.codes.permission.pages.publish': 'Publish pages and articles',
  'pages.comments': 'Public comments',
  'pages.commentsAfterPublish': 'Publish the article before adding public comments.',
  'pages.commentName': 'Display name',
  'pages.commentBody': 'Comment',
  'pages.commentAdd': 'Add public comment',
  'pages.commentRemove': 'Remove public comment',
  'pages.commentConfirm': 'Remove this public comment?',
  'pages.taxonomyName': 'Name',
  'pages.taxonomyView': 'View',
  'pages.taxonomyEmpty': 'No publications assigned.',
  'pages.new': 'New publication',
  'pages.create': 'Create draft',
  'pages.cancel': 'Cancel',
  'pages.listHelp': 'Find pages and articles in the language you want to edit.',
  'pages.search': 'Search titles or addresses',
  'pages.kind': 'Kind',
  'pages.language': 'Content language',
  'pages.state': 'Status',
  'pages.status.missing': 'Missing translation',
  'pages.status.draft': 'Draft',
  'pages.status.published': 'Published',
  'pages.status.changed': 'Unpublished changes',
  'pages.updated': 'Updated',
  'pages.total': 'Publications found: {total}',
  'pages.emptyHelp': 'Change the filters or create a publication.',
  'pages.editNamed': 'Edit {title}',
  'pages.viewNamed': 'View {title}',
  'pages.view': 'View',
  'pages.newLanguage': 'The first draft will use {locale}.',
  'pages.editHelp': 'Editing the {locale} translation.',
  'pages.all': 'All publications',
  'pages.createFailed': 'The publication could not be created.',
  'pages.creationRetry': 'The publication was created. Try again to save its first draft.',
  'pages.loadFailed': 'The publication could not be opened.',
  'pages.kindRequired': 'Choose page or article.',
  'pages.titleRequired': 'Enter a title.',
  'pages.translation': 'Translation',
  'pages.titlePlaceholder': 'Write a title',
  'pages.languageHelp':
    'Only the languages that the site serves can be chosen. Add a language to the site to write in it.',
  'pages.noLanguages': 'The site serves no language.',
  'pages.unservedLanguage': 'The site does not serve {locale}, so {shown} is shown.',
  'pages.unservedLanguageHelp':
    'Content in {locale} that was written before stays stored. To work on it again, add the language to locales.supported in bieberkit.config.ts and to the locales of the site.',
  'pages.details': 'Publication details',
  'pages.detailsHelp': 'Set how this translation is named and found.',
  'pages.slugHelp': 'Leave blank to generate an address from the title.',
  'pages.invalidTitleAddress': 'Use at least one letter or number to form a public address.',
  'pages.invalidSlug': 'Use at least one letter or number in the address.',
  'pages.excerptHelp': 'A short summary readers can see before opening the content.',
  'pages.contentHelp': 'Write and format the body of this translation.',
  'pages.delivery': 'Preview and publish',
  'pages.pendingSave': 'Save your changes before previewing or publishing.',
  'pages.saveFirst': 'Save a draft before previewing or publishing.',
  'pages.autosave': 'Save automatically',
  'pages.autosaving': 'Saving…',
  'pages.autosavePending': 'Changes are saved automatically in a moment.',
  'pages.savedAt': 'Saved at {time}',
  'pages.pickImage': 'Choose a picture',
  'pages.pickSearch': 'Search pictures by name',
  'pages.pickEmpty': 'Upload a picture in the media library and choose Public: anyone who has the address.',
  'pages.pickNone': 'No public pictures',
  'pages.pickHelp': 'Pictures that are public and ready in the media library. The page keeps their address.',
  'pages.pickBadAddress': 'This picture has no address that a page can keep. Choose another.',
  'pages.pickFailed': 'The media library could not be read.',
  'pages.pickPrevious': 'Previous',
  'pages.pickNext': 'Next',
  'pages.localDraft': 'There is a draft saved in this browser.',
  'pages.restoreDraft': 'Restore draft',
  'pages.discardDraft': 'Discard local draft',
  'pages.saveFailed': 'The draft could not be saved.',
  'pages.previewFailed': 'The preview link could not be created.',
  'pages.publishFailed': 'The publication could not be published.',
  'pages.confirmPublish': 'Publish this translation?',
  'pages.publishTarget': 'Publish “{title}” in {locale} to the public site.',
};
