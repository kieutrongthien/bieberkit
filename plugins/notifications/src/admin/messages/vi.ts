/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/messages/vi.ts
 * @description The Vietnamese texts of the notification screens (UI-05).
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
  'notifications.nav': 'Hộp thông báo',
  'notifications.bell': 'Hộp thông báo, {count} chưa đọc',
  'notifications.tab.inbox': 'Thông báo',
  'notifications.tab.preferences': 'Tùy chọn nhận',
  'notifications.show': 'Hiển thị thông báo nào',
  'notifications.show.all': 'Tất cả',
  'notifications.show.unread': 'Chưa đọc',
  'notifications.readAll': 'Đánh dấu đã đọc tất cả',
  'notifications.read': 'Đã đọc',
  'notifications.read.named': 'Đã đọc: {name}',
  'notifications.delete': 'Xóa',
  'notifications.delete.named': 'Xóa: {name}',
  'notifications.open': 'Mở liên kết',
  'notifications.unread': 'Mới',
  'notifications.loadError': 'Không tải được hộp thông báo',
  'notifications.none': 'Chưa có thông báo.',
  'notifications.noneUnread': 'Bạn đã đọc hết.',
  'notifications.column.level': 'Mức độ',
  'notifications.column.category': 'Loại',
  'notifications.level.info': 'Thông tin',
  'notifications.level.success': 'Thành công',
  'notifications.level.warning': 'Cảnh báo',
  'notifications.level.error': 'Lỗi',
  'notifications.channel.in-app': 'Trong trang quản trị',
  'notifications.channel.mail': 'Qua email',
  'notifications.choice.named': '{category}, {channel}',
  'notifications.preferences.help': 'Chọn cách nhận từng loại thông báo. Loại mới luôn bật cho đến khi bạn tắt.',
  'notifications.saved': 'Đã lưu',
  'notifications.send.nav': 'Gửi thông báo',
  'notifications.send.people': 'Người nhận',
  'notifications.send.search': 'Gõ tên hoặc email',
  'notifications.send.ids': 'Gõ mã người dùng',
  'notifications.send.title': 'Tiêu đề',
  'notifications.send.body': 'Nội dung',
  'notifications.send.categoryHelp': 'Chữ thường, số và dấu gạch ngang. Để trống là general.',
  'notifications.send.link': 'Liên kết',
  'notifications.send.mail': 'Gửi kèm email',
  'notifications.send.go': 'Gửi',
  'notifications.send.done': 'Đã gửi: {count} thông báo.',
  'notifications.send.queued': 'Đã xếp hàng, worker sẽ ghi thông báo.',
  'notifications.description': 'Những gì ứng dụng và mọi người gửi cho bạn.',
  'notifications.noneText': 'Thông báo gửi cho bạn sẽ hiện ở đây và ở biểu tượng chuông.',
  'notifications.noneUnreadText': 'Thông báo mới sẽ hiện ở đây.',
  'notifications.retry': 'Thử lại',
  'notifications.delete.ask': 'Xóa “{name}”?',
  'notifications.bell.all': 'Mở hộp thư',
  'notifications.bell.reading': 'Đang đọc',
  'notifications.send.description': 'Gửi thông tin cho mọi người, trong trang quản trị và qua email.',
  'notifications.send.section.to': 'Người nhận',
  'notifications.send.section.to.help': 'Những người sẽ nhận.',
  'notifications.send.section.message': 'Nội dung',
  'notifications.send.section.how': 'Cách gửi',
  'notifications.send.section.how.help': 'Thông báo luôn hiện trong trang quản trị. Mỗi người có thể tắt từng loại.',
  'notifications.send.more': 'Thêm',
  'notifications.send.preview': 'Người nhận sẽ thấy',
  'notifications.send.previewTitle': 'Tiêu đề',
  'notifications.send.linkUnsafe': 'Liên kết này sẽ không hiện: phải bắt đầu bằng https://, http:// hoặc /.',
  'notifications.codes.value.general': 'Chung',
  'notifications.codes.module.notifications': 'Thông báo',
  'notifications.codes.permission.notifications.read': 'Xem mọi thông báo đã gửi',
  'notifications.codes.permission.notifications.manage': 'Quản lý thông báo đã gửi',
  'notifications.codes.permission.notifications.send': 'Gửi thông báo',
  'notifications.codes.permission.notifications.read-own': 'Xem thông báo của chính mình',
  'notifications.codes.permission.notifications.update-own': 'Đánh dấu đã đọc thông báo của mình',
  'notifications.codes.permission.notifications.delete-own': 'Xóa thông báo của chính mình',
  'notifications.codes.audit.notifications.notification.sent': 'đã gửi một thông báo',
  'notifications.codes.audit.notifications.notification.read': 'đã đọc một thông báo',
  'notifications.codes.audit.notifications.notification.read-all': 'đã đánh dấu mọi thông báo là đã đọc',
  'notifications.codes.audit.notifications.notification.deleted': 'đã xóa một thông báo',
  'notifications.codes.audit.notifications.notification.pruned': 'đã xóa các thông báo cũ',
  'notifications.codes.audit.notifications.preferences.updated': 'đã đổi cách nhận thông báo',
  'notifications.codes.entity.notifications.Notification': 'Thông báo',
  'notifications.codes.field.notifications.Notification.userId': 'Người nhận',
  'notifications.codes.field.notifications.Notification.title': 'Tiêu đề',
  'notifications.codes.field.notifications.Notification.body': 'Nội dung',
  'notifications.codes.field.notifications.Notification.level': 'Mức độ',
  'notifications.codes.field.notifications.Notification.category': 'Loại',
  'notifications.codes.field.notifications.Notification.link': 'Liên kết',
  'notifications.codes.field.notifications.Notification.data': 'Dữ liệu kèm theo',
  'notifications.codes.field.notifications.Notification.dedupeKey': 'Khóa chống trùng',
  'notifications.codes.field.notifications.Notification.readAt': 'Đã đọc lúc',
  'notifications.codes.field.notifications.Notification.expiresAt': 'Hết hạn lúc',
  'notifications.codes.field.notifications.Notification.createdAt': 'Gửi lúc',
  'notifications.codes.field.notifications.Notification.updatedAt': 'Thay đổi lúc',
  'notifications.codes.value.info': 'Thông tin',
  'notifications.codes.value.success': 'Thành công',
  'notifications.codes.value.warning': 'Cảnh báo',
  'notifications.codes.value.error': 'Lỗi',
};
