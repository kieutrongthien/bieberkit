/**
 * BieberKit
 *
 * @file        plugins/roles/src/admin/messages/vi.ts
 * @description The Vietnamese texts of the roles screens (UI-05).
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

import type { MessageKey } from './en.ts';

export const vi: Readonly<Record<MessageKey, string>> = {
  'roles.nav': 'Vai trò',
  'roles.list.label': 'Vai trò',
  'roles.add': 'Thêm vai trò',
  'roles.empty': 'Chưa có vai trò.',
  'roles.column.name': 'Tên',
  'roles.column.rules': 'Quy tắc',
  'roles.column.person': 'Tên',
  'roles.system': 'Có sẵn',
  'roles.systemNote': 'Vai trò có sẵn: chỉ đổi được quy tắc xác thực hai lớp, và không xóa được.',
  'roles.name': 'Tên vai trò',
  'roles.requireMfa': 'Thành viên bắt buộc xác thực hai lớp',
  'roles.requireMfa.short': 'Hai lớp',
  'roles.ipRestricted': 'Thành viên chỉ đăng nhập từ mạng được phép',
  'roles.ipRestricted.short': 'Mạng được phép',
  'roles.wholeModule': 'Tất cả quyền của {module}',
  'roles.new.title': 'Thêm vai trò',
  'roles.new.create': 'Tạo',
  'roles.new.created': 'Đã thêm vai trò',
  'roles.save': 'Lưu',
  'roles.saved': 'Đã lưu',
  'roles.back': 'Tất cả vai trò',
  'roles.missing': 'Vai trò này không tồn tại',
  'roles.tab.permissions': 'Quyền',
  'roles.tab.members': 'Thành viên ({count})',
  'roles.duplicate': 'Nhân bản',
  'roles.duplicate.title': 'Nhân bản {name}',
  'roles.duplicate.name': '{name} (bản sao)',
  'roles.copied': 'Đã nhân bản vai trò',
  'roles.delete': 'Xóa',
  'roles.delete.title': 'Xóa {name}',
  'roles.delete.nobody': 'Không ai giữ vai trò này.',
  'roles.delete.reassign': '{count} người đang giữ vai trò này. Chọn vai trò thay thế cho họ.',
  'roles.delete.to': 'Vai trò thay thế',
  'roles.deleted': 'Đã xóa vai trò',
  'roles.members': 'Thành viên',
  'roles.noMembers': 'Chưa ai giữ vai trò này.',
  'roles.give': 'Cấp vai trò',
  'roles.give.people': 'Người dùng',
  'roles.give.search': 'Gõ tên hoặc email',
  'roles.give.ids': 'Gõ mã người dùng',
  'roles.give.group': 'Chỉ trong nhóm',
  'roles.give.groupHelp': 'Để trống để cấp vai trò ở mọi nơi.',
  'roles.take': 'Thu hồi',
  'roles.take.named': 'Thu hồi vai trò của {name}',
  'roles.results': 'Kết quả',
  'roles.result.assigned': 'đã cấp',
  'roles.result.revoked': 'đã thu hồi',
  'roles.result.unchanged': 'không đổi',
  'roles.result.not_found': 'không tìm thấy',
  'roles.result.refused': 'bị từ chối',
  'roles.description': 'Vai trò là một nhóm quyền mà bạn cấp cho mọi người.',
  'roles.emptyText': 'Thêm một vai trò để quy định người giữ nó được làm gì.',
  'roles.column.areas': 'Mở được',
  'roles.column.members': 'Thành viên',
  'roles.areas.none': 'Chưa mở gì',
  'roles.section.role': 'Vai trò',
  'roles.section.role.help': 'Tên và cách người giữ vai trò này đăng nhập.',
  'roles.section.permissions': 'Quyền',
  'roles.section.permissions.help': 'Người giữ vai trò này được làm gì.',
  'roles.permissions.search': 'Tìm quyền',
  'roles.permissions.chosen': 'Đã chọn {count} trên {total}',
  'roles.permissions.nothing': 'Không có quyền nào khớp.',
  'roles.permissions.none': 'Vai trò này không cấp quyền nào.',
  'roles.rule.on': 'Bắt buộc',
  'roles.rule.off': 'Không bắt buộc',
  'roles.id': 'Mã vai trò',
  'roles.noMembersText': 'Cấp vai trò cho ai đó thì họ sẽ hiện ở đây.',
  'roles.refused.ROLES_ESCALATION': 'vì vai trò cấp nhiều quyền hơn quyền bạn đang có',
  'roles.refused.USERS_SELF_ACTION': 'vì không ai làm việc này với chính tài khoản của mình',
  'roles.refused.USERS_LAST_ADMIN': 'vì đây là quản trị viên đang hoạt động cuối cùng',
  'roles.warning.AUTH_MFA_ENROL_REQUIRED': 'Người này phải thiết lập xác thực hai lớp.',
  'roles.codes.module.roles': 'Vai trò',
  'roles.codes.permission.roles.read': 'Xem vai trò',
  'roles.codes.permission.roles.manage': 'Thêm, sửa và gán vai trò',
};
