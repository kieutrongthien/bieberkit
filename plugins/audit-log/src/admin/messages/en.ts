/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/messages/en.ts
 * @description The English texts of the history tab (UI-05).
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
  'audit-log.history': 'History',
  'audit-log.none': 'Nothing was recorded for this row',
  'audit-log.denied': 'The history is not open to you',
  'audit-log.nav': 'Audit log',
  'audit-log.tab.entries': 'Entries',
  'audit-log.tab.holds': 'Holds',
  'audit-log.column.action': 'Action',
  'audit-log.column.at': 'When',
  'audit-log.column.who': 'Who',
  'audit-log.column.entity': 'Entity',
  'audit-log.recordId': 'Record id',
  'audit-log.actorId': 'User id',
  'audit-log.requestId': 'Request id',
  'audit-log.reason': 'Reason',
  'audit-log.changed': 'Changed fields',
  'audit-log.data': 'Recorded data',
  'audit-log.system': 'System',
  'audit-log.entry': 'Entry',
  'audit-log.missing': 'This entry does not exist',
  'audit-log.noEntries': 'No entry matches.',
  'audit-log.loadError': 'The audit log could not be loaded',
  'audit-log.filter.from': 'From',
  'audit-log.filter.to': 'To',
  'audit-log.filter.apply': 'Filter',
  'audit-log.filter.clear': 'Clear',
  'audit-log.filter.id': 'This is not an id.',
  'audit-log.export.csv': 'Export CSV',
  'audit-log.export.ndjson': 'Export NDJSON',
  'audit-log.hold.show': 'Which holds',
  'audit-log.hold.active': 'Active',
  'audit-log.hold.released': 'Released',
  'audit-log.hold.all': 'All',
  'audit-log.hold.none': 'No holds.',
  'audit-log.hold.what': 'Keeps',
  'audit-log.hold.since': 'Since',
  'audit-log.hold.state': 'State',
  'audit-log.hold.place': 'Place a hold',
  'audit-log.hold.placed': 'The hold was placed',
  'audit-log.hold.help': 'Say what to keep: an entity, one record of it, or what one user did.',
  'audit-log.hold.release': 'Release',
  'audit-log.hold.release.named': 'Release: {name}',
  'audit-log.hold.releaseAsk': 'Release this hold? What it keeps may be deleted.',
  'audit-log.hold.releasedNote': 'The hold was released',
  'audit-log.codes.module.audit-log': 'Audit log',
  'audit-log.codes.permission.audit-log.read': 'View the audit log',
  'audit-log.codes.permission.audit-log.export': 'Export the audit log',
  'audit-log.codes.permission.audit-log.hold': 'Place and release holds',
} as const;

export type MessageKey = keyof typeof en;
