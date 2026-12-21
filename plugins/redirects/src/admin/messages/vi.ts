/**
 * BieberKit
 *
 * @file        plugins/redirects/src/admin/messages/vi.ts
 * @description Labels for the redirects admin screen in vi.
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

export const vi: Texts = {
  'redirects.title': 'Chuyển hướng',
  'redirects.source': 'Đường dẫn nguồn',
  'redirects.target': 'Đích chuyển hướng',
  'redirects.status': 'Trạng thái',
  'redirects.save': 'Lưu quy tắc',
  'redirects.clear': 'Xóa nội dung biểu mẫu',
  'redirects.edit': 'Sửa',
  'redirects.remove': 'Xóa',
  'redirects.confirm': 'Xóa quy tắc chuyển hướng này?',
  'redirects.empty': 'Chưa có quy tắc chuyển hướng',
  'redirects.retry': 'Thử lại',
  'redirects.actions': 'Thao tác',
  'redirects.targetRequired': 'Đổi đích chuyển hướng',
  'redirects.410': 'Trang đã bị gỡ (410)',
  'redirects.301': 'Chuyển hướng vĩnh viễn (301)',
  'redirects.302': 'Chuyển hướng tạm thời (302)',
  'redirects.307': 'Chuyển hướng tạm thời (307)',
  'redirects.308': 'Chuyển hướng vĩnh viễn (308)',
  'redirects.codes.module.redirects': 'Chuyển hướng',
  'redirects.codes.permission.redirects.manage': 'Quản lý chuyển hướng công khai',
  'redirects.codes.permission.redirects.read': 'Xem chuyển hướng công khai',
  'redirects.help': 'Giữ liên kết cũ hoạt động khi trang chuyển địa chỉ hoặc thông báo trang đã bị xóa.',
  'redirects.new': 'Thêm chuyển hướng',
  'redirects.emptyHelp': 'Thêm chuyển hướng khi địa chỉ trang thay đổi để người đọc vẫn tìm thấy nội dung.',
  'redirects.saved': 'Đã lưu chuyển hướng',
  'redirects.removed': 'Đã xóa chuyển hướng',
  'redirects.leave': 'Bạn có thay đổi chưa lưu. Rời trang này?',
  'redirects.confirmNamed': 'Xóa chuyển hướng từ {source}?',
  'redirects.destinationTitle': 'Trang đích của người đọc',
  'redirects.destinationHelp': 'Chọn điều xảy ra khi người đọc mở địa chỉ cũ.',
  'redirects.sourceHelp': 'Đường dẫn cũ bắt đầu bằng /. Không thể đổi sau khi tạo.',
  'redirects.statusHelp':
    'Dùng vĩnh viễn cho thay đổi lâu dài, tạm thời cho thay đổi ngắn hạn, hoặc đã xóa nếu không có trang thay thế.',
  'redirects.removedHelp': 'Người đọc nhận thông báo trang đã xóa. Không cần địa chỉ đích.',
  'redirects.cancel': 'Hủy',
};
