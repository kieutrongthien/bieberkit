/**
 * BieberKit
 *
 * @file        plugins/users/src/routes/people-messages.ts
 * @description The sentences, in each language of the admin, of what the import of people refuses a row with (IO-06, UI-40).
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

import type { MessageCatalog } from '@bieberkit/transfer';

/** The sentences of the import of people, for what only people are refused with (IO-06). */
export const PEOPLE_MESSAGES: MessageCatalog = {
  en: {
    USERS_ROLE_UNKNOWN: 'There is no role "{role}".',
    USERS_ROLE_REQUIRED: 'A person added in a tenant needs a role of that tenant. Name at least one role.',
    ROLES_ESCALATION: 'A role can only grant permissions that you hold yourself.',
    ROLES_SELF_LOCKOUT: 'You hold this role and have no second factor, so this would stop you at once.',
    ROLES_IN_USE: 'The role has members.',
    AUTH_ROLE_NOT_FOUND: 'The role does not exist in this tenant.',
    GROUPS_INVALID: 'A person is in at most 50 groups, each with a name of 1 to 120 characters.',
    USERS_EMAIL_TAKEN: 'Another user has this email.',
    USERS_NOT_FOUND: 'The user does not exist.',
    USERS_SELF_ACTION: 'Nobody does this to their own account.',
    USERS_LAST_ADMIN: 'This is the last active administrator.',
    USERS_OUT_OF_SCOPE: 'You manage the users of your own groups, so the groups of this user must be among them.',
    USERS_MANAGED_EXTERNALLY: 'This user is managed by {source}.',
    USERS_CREATE_REFUSED: 'This account cannot be made.',
    USERS_RATE_LIMITED: 'Too many of these mails were sent in a short time.',
  },
  vi: {
    USERS_ROLE_UNKNOWN: 'Không có vai trò "{role}".',
    USERS_ROLE_REQUIRED:
      'Người được thêm vào một tenant cần có một vai trò của tenant đó. Hãy ghi ít nhất một vai trò.',
    ROLES_ESCALATION: 'Một vai trò chỉ được cấp những quyền mà chính bạn đang có.',
    ROLES_SELF_LOCKOUT: 'Bạn đang có vai trò này mà chưa bật xác thực hai lớp, nên việc này sẽ chặn bạn ngay.',
    ROLES_IN_USE: 'Vai trò này đang có thành viên.',
    AUTH_ROLE_NOT_FOUND: 'Vai trò không có trong tenant này.',
    GROUPS_INVALID: 'Một người thuộc tối đa 50 nhóm, tên mỗi nhóm dài 1 đến 120 ký tự.',
    USERS_EMAIL_TAKEN: 'Đã có người dùng khác dùng email này.',
    USERS_NOT_FOUND: 'Người dùng không tồn tại.',
    USERS_SELF_ACTION: 'Không ai làm việc này với chính tài khoản của mình.',
    USERS_LAST_ADMIN: 'Đây là quản trị viên đang hoạt động cuối cùng.',
    USERS_OUT_OF_SCOPE: 'Bạn chỉ quản lý người dùng trong nhóm của mình, nên nhóm của người này phải nằm trong đó.',
    USERS_MANAGED_EXTERNALLY: 'Người dùng này do {source} quản lý.',
    USERS_CREATE_REFUSED: 'Không tạo được tài khoản này.',
    USERS_RATE_LIMITED: 'Đã gửi quá nhiều thư loại này trong thời gian ngắn.',
  },
  zh: {
    USERS_ROLE_UNKNOWN: '没有名为“{role}”的角色。',
    USERS_ROLE_REQUIRED: '在租户中添加的人员需要该租户的角色。请至少填写一个角色。',
    ROLES_ESCALATION: '角色只能授予你自己拥有的权限。',
    ROLES_SELF_LOCKOUT: '你拥有此角色但尚未开启两步验证，此操作会立即让你无法使用。',
    ROLES_IN_USE: '此角色仍有成员。',
    AUTH_ROLE_NOT_FOUND: '此租户中没有该角色。',
    GROUPS_INVALID: '每人最多属于 50 个分组，每个分组名称为 1 到 120 个字符。',
    USERS_EMAIL_TAKEN: '已有其他用户使用此邮箱。',
    USERS_NOT_FOUND: '用户不存在。',
    USERS_SELF_ACTION: '不能对自己的账户执行此操作。',
    USERS_LAST_ADMIN: '这是最后一位在用的管理员。',
    USERS_OUT_OF_SCOPE: '你只能管理自己分组内的用户，因此该用户的分组必须在其中。',
    USERS_MANAGED_EXTERNALLY: '此用户由 {source} 管理。',
    USERS_CREATE_REFUSED: '无法创建此账户。',
    USERS_RATE_LIMITED: '短时间内发送的此类邮件过多。',
  },
};
