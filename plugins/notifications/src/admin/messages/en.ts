/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/messages/en.ts
 * @description The English texts of the notification screens (UI-05).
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
  'notifications.nav': 'Inbox',
  'notifications.bell': 'Inbox, {count} unread',
  'notifications.tab.inbox': 'Notifications',
  'notifications.tab.preferences': 'Preferences',
  'notifications.show': 'Which notifications',
  'notifications.show.all': 'All',
  'notifications.show.unread': 'Unread',
  'notifications.readAll': 'Mark all as read',
  'notifications.read': 'Mark as read',
  'notifications.read.named': 'Mark as read: {name}',
  'notifications.delete': 'Delete',
  'notifications.delete.named': 'Delete: {name}',
  'notifications.open': 'Open the link',
  'notifications.unread': 'New',
  'notifications.loadError': 'The inbox could not be loaded',
  'notifications.none': 'No notifications.',
  'notifications.noneUnread': 'Everything is read.',
  'notifications.column.level': 'Level',
  'notifications.column.category': 'Category',
  'notifications.level.info': 'Information',
  'notifications.level.success': 'Success',
  'notifications.level.warning': 'Warning',
  'notifications.level.error': 'Error',
  'notifications.channel.in-app': 'In the admin',
  'notifications.channel.mail': 'By email',
  'notifications.choice.named': '{category}, {channel}',
  'notifications.preferences.help':
    'Choose how each kind of notification reaches you. A new kind is on until you turn it off.',
  'notifications.saved': 'Saved',
  'notifications.send.nav': 'Send a notification',
  'notifications.send.people': 'To',
  'notifications.send.search': 'Type a name or an email',
  'notifications.send.ids': 'Type user ids',
  'notifications.send.idsInvalid':
    'A person is the id of a user, such as 0190a5d2-7b1c-7a3e-8f10-2c4d5e6f7a8b. Pick people from the list when you can search them.',
  'notifications.send.title': 'Title',
  'notifications.send.body': 'Message',
  'notifications.send.categoryHelp': 'Lower case letters, digits and dashes. Empty means general.',
  'notifications.send.link': 'Link',
  'notifications.send.mailOff': 'Sending notifications by email is turned off in the settings.',
  'notifications.send.mail': 'Also send by email',
  'notifications.send.cancel': 'Cancel',
  'notifications.send.go': 'Send',
  'notifications.send.done': 'Sent. Notifications written: {count}.',
  'notifications.send.queued': 'Queued. The worker writes the notifications.',
  'notifications.description': 'What the application and its people told you.',
  'notifications.noneText': 'What is sent to you appears here and in the bell.',
  'notifications.noneUnreadText': 'New notifications appear here.',
  'notifications.retry': 'Try again',
  'notifications.delete.ask': 'Delete “{name}”?',
  'notifications.bell.all': 'Open the inbox',
  'notifications.bell.reading': 'Reading',
  'notifications.send.section.how.help':
    'It always shows in the admin. Each person can turn a kind of notification off.',
  'notifications.send.more': 'More',
  'notifications.send.preview': 'What they get',
  'notifications.send.previewTitle': 'The title',
  'notifications.send.linkUnsafe': 'This link is not shown: it must start with https://, http:// or /.',
  'notifications.codes.value.general': 'General',
  'notifications.codes.module.notifications': 'Notifications',
  'notifications.codes.permission.notifications.read': 'View all sent notifications',
  'notifications.codes.permission.notifications.manage': 'Manage sent notifications',
  'notifications.codes.permission.notifications.send': 'Send notifications',
  'notifications.codes.permission.notifications.read-own': 'View their own notifications',
  'notifications.codes.permission.notifications.update-own': 'Mark their own notifications as read',
  'notifications.codes.permission.notifications.delete-own': 'Delete their own notifications',
  'notifications.codes.audit.notifications.notification.sent': 'sent a notification',
  'notifications.codes.audit.notifications.notification.read': 'read a notification',
  'notifications.codes.audit.notifications.notification.read-all': 'marked all notifications as read',
  'notifications.codes.audit.notifications.notification.deleted': 'deleted a notification',
  'notifications.codes.audit.notifications.notification.pruned': 'removed old notifications',
  'notifications.codes.audit.notifications.preferences.updated': 'changed which notifications reach them',
  'notifications.codes.entity.notifications.Notification': 'Notification',
  'notifications.codes.field.notifications.Notification.userId': 'Recipient',
  'notifications.codes.field.notifications.Notification.title': 'Title',
  'notifications.codes.field.notifications.Notification.body': 'Message',
  'notifications.codes.field.notifications.Notification.level': 'Level',
  'notifications.codes.field.notifications.Notification.category': 'Category',
  'notifications.codes.field.notifications.Notification.link': 'Link',
  'notifications.codes.field.notifications.Notification.data': 'Extra data',
  'notifications.codes.field.notifications.Notification.dedupeKey': 'Duplicate key',
  'notifications.codes.field.notifications.Notification.readAt': 'Read at',
  'notifications.codes.field.notifications.Notification.expiresAt': 'Expires at',
  'notifications.codes.field.notifications.Notification.createdAt': 'Sent at',
  'notifications.codes.field.notifications.Notification.updatedAt': 'Changed at',
  'notifications.codes.value.info': 'Information',
  'notifications.codes.value.success': 'Success',
  'notifications.codes.value.warning': 'Warning',
  'notifications.codes.value.error': 'Error',
} as const;

export type MessageKey = keyof typeof en;
