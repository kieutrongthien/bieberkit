/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/messages/en.ts
 * @description The English texts of the roles screens (UI-05).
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
  'roles.nav': 'Roles',
  'roles.list.label': 'Roles',
  'roles.add': 'Add a role',
  'roles.empty': 'No roles.',
  'roles.column.name': 'Name',
  'roles.column.rules': 'Rules',
  'roles.column.person': 'Name',
  'roles.system': 'Built in',
  'roles.systemNote': 'A built-in role. Only the rule of the second factor can be changed, and it cannot be deleted.',
  'roles.name': 'Role name',
  'roles.requireMfa': 'Its members must use a second factor',
  'roles.requireMfa.short': 'Second factor',
  'roles.ipRestricted': 'Its members sign in only from the allowed networks',
  'roles.ipRestricted.short': 'Allowed networks',
  'roles.wholeModule': 'All of {module}',
  'roles.new.title': 'Add a role',
  'roles.new.create': 'Create',
  'roles.new.created': 'The role was added',
  'roles.save': 'Save',
  'roles.saved': 'Saved',
  'roles.back': 'All roles',
  'roles.missing': 'This role does not exist',
  'roles.tab.permissions': 'Permissions',
  'roles.tab.members': 'Members ({count})',
  'roles.duplicate': 'Duplicate',
  'roles.duplicate.title': 'Duplicate {name}',
  'roles.duplicate.name': '{name} copy',
  'roles.copied': 'The role was copied',
  'roles.delete': 'Delete',
  'roles.delete.title': 'Delete {name}',
  'roles.delete.nobody': 'Nobody holds this role.',
  'roles.delete.reassign': '{count} people hold this role. Choose the role that they get instead.',
  'roles.delete.to': 'Role that takes them',
  'roles.deleted': 'The role was deleted',
  'roles.members': 'Members',
  'roles.noMembers': 'Nobody holds this role.',
  'roles.give': 'Give the role',
  'roles.give.people': 'People',
  'roles.give.search': 'Type a name or an email',
  'roles.give.ids': 'Type user ids',
  'roles.give.group': 'Only in the group',
  'roles.give.groupHelp': 'Leave it empty to give the role everywhere.',
  'roles.take': 'Take away',
  'roles.take.named': 'Take away from {name}',
  'roles.results': 'What happened',
  'roles.result.assigned': 'given',
  'roles.result.revoked': 'taken away',
  'roles.result.unchanged': 'no change',
  'roles.result.not_found': 'not found',
  'roles.result.refused': 'refused',
  'roles.description': 'A role is a set of permissions that you give to people.',
  'roles.emptyText': 'Add a role to say what the people who hold it may do.',
  'roles.column.areas': 'Opens',
  'roles.column.members': 'Members',
  'roles.areas.none': 'Nothing yet',
  'roles.section.role': 'Role',
  'roles.section.role.help': 'Its name, and how those who hold it sign in.',
  'roles.section.permissions': 'Permissions',
  'roles.section.permissions.help': 'What those who hold this role may do.',
  'roles.permissions.search': 'Search permissions',
  'roles.permissions.chosen': '{count} of {total} chosen',
  'roles.permissions.nothing': 'No permission matches your search.',
  'roles.permissions.none': 'This role grants no permission.',
  'roles.rule.on': 'Required',
  'roles.rule.off': 'Not required',
  'roles.id': 'Role id',
  'roles.noMembersText': 'Give the role to people, and they appear here.',
  'roles.refused.ROLES_ESCALATION': 'because the role grants more than you hold yourself',
  'roles.refused.USERS_SELF_ACTION': 'because nobody does this to their own account',
  'roles.refused.USERS_LAST_ADMIN': 'because this is the last active administrator',
  'roles.warning.AUTH_MFA_ENROL_REQUIRED': 'This person has to set up a second factor.',
  'roles.codes.module.roles': 'Roles',
  'roles.codes.permission.roles.read': 'View roles',
  'roles.codes.permission.roles.manage': 'Add, change and give roles',
} as const;

export type MessageKey = keyof typeof en;
