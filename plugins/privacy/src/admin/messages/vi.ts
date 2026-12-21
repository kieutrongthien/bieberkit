/**
 * BieberKit
 *
 * @file        plugins/privacy/src/admin/messages/vi.ts
 * @description The Vietnamese texts of the privacy requests screen (UI-05).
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
  'privacy.title': 'Yêu cầu về dữ liệu cá nhân',
  'privacy.help':
    'Những gì mọi người yêu cầu về dữ liệu cá nhân của họ: xem, sửa hoặc xóa. Mỗi yêu cầu có hạn trả lời.',
  'privacy.new': 'Yêu cầu mới',
  'privacy.cancel': 'Hủy',
  'privacy.saved': 'Đã tạo yêu cầu',
  'privacy.moved': 'Đã cập nhật yêu cầu',
  'privacy.empty': 'Chưa có yêu cầu',
  'privacy.emptyHelp': 'Yêu cầu xuất hiện ở đây khi có người hỏi về dữ liệu của họ và cán bộ ghi lại.',
  'privacy.subject': 'Người yêu cầu',
  'privacy.subjectHelp': 'Giá trị dùng để tìm người đó trong dữ liệu, thường là địa chỉ email.',
  'privacy.kind': 'Yêu cầu',
  'privacy.kindHelp':
    'Xem dữ liệu sẽ tạo một tệp chứa dữ liệu của người đó. Xóa sẽ ẩn danh dữ liệu khi bạn hoàn tất yêu cầu. Sửa chỉ được ghi lại.',
  'privacy.kind.access': 'Xem dữ liệu của họ',
  'privacy.kind.correction': 'Sửa dữ liệu của họ',
  'privacy.kind.deletion': 'Xóa dữ liệu của họ',
  'privacy.status': 'Trạng thái',
  'privacy.status.open': 'Mới',
  'privacy.status.in_progress': 'Đang xử lý',
  'privacy.status.completed': 'Hoàn tất',
  'privacy.status.rejected': 'Từ chối',
  'privacy.due': 'Hạn',
  'privacy.overdue': 'Quá hạn',
  'privacy.details': 'Chi tiết',
  'privacy.start': 'Bắt đầu',
  'privacy.complete': 'Hoàn tất',
  'privacy.reject': 'Từ chối',
  'privacy.confirm.start': 'Bắt đầu xử lý yêu cầu của {name}?',
  'privacy.confirm.complete': 'Hoàn tất yêu cầu của {name}?',
  'privacy.confirmDeletion':
    'Hoàn tất yêu cầu của {name}? Dữ liệu cá nhân của họ sẽ bị ẩn danh ngay và không thể hoàn tác. Nhật ký kiểm toán vẫn được giữ.',
  'privacy.rejectTitle': 'Từ chối yêu cầu',
  'privacy.note': 'Lý do',
  'privacy.noteHelp': 'Nêu lý do để người yêu cầu và người đọc sau này hiểu được.',
  'privacy.file': 'Tệp',
  'privacy.download': 'Tải xuống',
  'privacy.unmatched': 'Bị bỏ qua: dữ liệu cá nhân không có trường xác định người',
  'privacy.unreadable': 'Bị bỏ qua: bạn không có quyền đọc',
  'privacy.held': 'Được giữ lại do lệnh giữ pháp lý',
  'privacy.codes.module.privacy': 'Quyền riêng tư',
  'privacy.codes.permission.privacy.requests.manage': 'Tạo và xử lý yêu cầu về dữ liệu cá nhân',
  'privacy.codes.permission.privacy.requests.read': 'Xem yêu cầu về dữ liệu cá nhân',
};
