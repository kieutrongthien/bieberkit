/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/messages/en.ts
 * @description The English texts of the control of a file (UI-05).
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

export const en = {
  'media.file.type': 'This file is not of a type that the field takes: {types}',
  'media.file.empty': 'The file is empty',
  'media.file.noSigning': 'The storage cannot take an upload from the browser. Use an S3 disk for files.',
  'media.file.failed': 'The file could not be sent',
  'media.file.sending': 'Sending',
  'media.file.remove': 'Remove',
  'media.file.removeNamed': 'Remove the file of {name}',
  'media.nav': 'Media',
  'media.any': 'any',
  'media.search': 'Search by file name',
  'media.loadError': 'The files could not be loaded',
  'media.column.name': 'File',
  'media.column.kind': 'Type',
  'media.column.size': 'Size',
  'media.column.status': 'State',
  'media.column.visibility': 'Access',
  'media.column.added': 'Added',
  'media.kind.image': 'Image',
  'media.kind.video': 'Video',
  'media.kind.audio': 'Audio',
  'media.kind.document': 'Document',
  'media.kind.other': 'Other',
  'media.status.pending': 'Waiting for upload',
  'media.status.ready': 'Ready',
  'media.status.rejected': 'Rejected',
  'media.visibility.private': 'Private',
  'media.visibility.public': 'Public',
  'media.upload': 'Upload files',
  'media.upload.visibility': 'Access of the new files',
  'media.upload.limit': 'Up to {size} a file.',
  'media.upload.used': '{used} used.',
  'media.upload.types': 'Types: {types}.',
  'media.upload.empty': 'The file is empty',
  'media.upload.type': 'This type of file is not allowed',
  'media.upload.size': 'Larger than {size}',
  'media.upload.failed': 'These files were not uploaded',
  'media.folder.where': 'Folder',
  'media.folder.all': 'All files',
  'media.folder.open': 'Open the folder {name}',
  'media.folder.new': 'New folder',
  'media.folder.rename': 'Rename folder',
  'media.folder.delete': 'Delete folder',
  'media.folder.deleted': 'The folder was deleted',
  'media.folder.name': 'Folder name',
  'media.file.title': 'File',
  'media.missing': 'This file does not exist',
  'media.download': 'Download',
  'media.move': 'Move',
  'media.move.to': 'Move to: {name}',
  'media.move.up': 'Up one folder',
  'media.move.here': 'Move here',
  'media.moved': 'The file was moved',
  'media.delete': 'Delete',
  'media.deleted': 'The file was deleted',
  'media.alt': 'Alternative text',
  'media.altHelp': 'What an image shows, for people who cannot see it.',
  'media.description': 'Description',
  'media.save': 'Save',
  'media.saved': 'Saved',
  'media.upload.held': '{used} of {quota} used.',
  'media.upload.quota': 'It does not fit in the quota',
  'media.pageHelp': 'The files and pictures of the application.',
  'media.files': 'Files',
  'media.none': 'No files here',
  'media.noneText': 'Drop files here, or choose them above.',
  'media.noMatch': 'No file matches',
  'media.noMatchText': 'Change or clear the filters.',
  'media.retry': 'Try again',
  'media.view': 'How the files are shown',
  'media.view.grid': 'Grid',
  'media.view.list': 'List',
  'media.choose': 'Choose {name}',
  'media.upload.drop': 'Drop files anywhere on the library, or choose them',
  'media.upload.as.private': 'New files: private',
  'media.upload.as.public': 'New files: public',
  'media.upload.clear': 'Clear the list of uploads',
  'media.upload.progress': 'Uploads',
  'media.upload.progressOf': 'Progress of {name}',
  'media.visibility.private.help': 'Private: only people who may see the library',
  'media.visibility.public.help': 'Public: anyone who has the address',
  'media.technical.id': 'File id',
  'media.technical.type': 'Content type',
  'media.bulk.noAnswer': 'The server did not answer',
  'media.bulk.deleteTitle': 'Delete {count} files?',
  'media.bulk.deleteText': 'What names a deleted file no longer shows it.',
  'media.deleteAsk': 'Delete “{name}”?',
  'media.folder.deleteAsk': 'Delete the folder “{name}”?',
  'media.folder.deleteText': 'Only an empty folder can be deleted.',
  'media.home.title': 'Space used',
  'media.home.used': 'Used',
  'media.home.quota': 'Quota',
  'media.home.share': 'Share of the quota that is used',
  'media.home.open': 'Open the library',
  'media.codes.module.media': 'Media',
  'media.codes.permission.media.read': 'View and download files',
  'media.codes.permission.media.upload': 'Upload files',
  'media.codes.permission.media.manage': 'Organize and delete files',
  'media.codes.audit.media.file.created': 'added a file',
  'media.codes.audit.media.file.confirmed': 'finished uploading a file',
  'media.codes.audit.media.file.rejected': 'had an upload refused',
  'media.codes.audit.media.file.downloaded': 'downloaded a file',
  'media.codes.audit.media.file.updated': 'changed a file',
  'media.codes.audit.media.file.deleted': 'deleted a file',
  'media.codes.audit.media.file.expired': 'removed an upload that was never finished',
  'media.codes.audit.media.file.resized': 'made smaller sizes of a picture',
  'media.codes.audit.media.folder.created': 'added a folder',
  'media.codes.audit.media.folder.renamed': 'renamed a folder',
  'media.codes.audit.media.folder.moved': 'moved a folder',
  'media.codes.audit.media.folder.deleted': 'deleted a folder',
  'media.codes.entity.media.Media': 'File',
  'media.codes.entity.media.Folder': 'Folder',
} as const;

export type MessageKey = keyof typeof en;
