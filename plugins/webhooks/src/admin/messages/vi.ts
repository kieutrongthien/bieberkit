/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/admin/messages/vi.ts
 * @description Vietnamese texts of the webhooks screens.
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
  'webhooks.title': 'Webhook',
  'webhooks.help':
    'Gửi các sự kiện của không gian làm việc này sang hệ thống khác ngay khi chúng xảy ra, có chữ ký để bên nhận tin cậy.',
  'webhooks.new': 'Điểm nhận mới',
  'webhooks.edit': 'Sửa',
  'webhooks.remove': 'Xóa',
  'webhooks.rotate': 'Đổi khóa bí mật',
  'webhooks.enable': 'Bật',
  'webhooks.disable': 'Tắt',
  'webhooks.name': 'Tên',
  'webhooks.url': 'URL',
  'webhooks.events': 'Sự kiện',
  'webhooks.enabled': 'Trạng thái',
  'webhooks.on': 'Bật',
  'webhooks.off': 'Tắt',
  'webhooks.empty': 'Chưa có điểm nhận nào',
  'webhooks.emptyHelp': 'Thêm một điểm nhận để bắt đầu gửi sự kiện sang hệ thống khác.',
  'webhooks.saved': 'Đã lưu điểm nhận',
  'webhooks.removed': 'Đã xóa điểm nhận',
  'webhooks.leave': 'Bạn có thay đổi chưa lưu. Rời khỏi trang này?',
  'webhooks.cancel': 'Hủy',
  'webhooks.confirmRemove': 'Xóa điểm nhận {name}? Nhật ký của nó vẫn được giữ.',
  'webhooks.confirmRotate': 'Đổi khóa bí mật của {name}? Khóa cũ ngừng dùng được ngay.',
  'webhooks.formTitle': 'Gửi sự kiện đến đâu',
  'webhooks.formHelp': 'Mỗi sự kiện khớp được gửi đến URL bằng một yêu cầu POST JSON có chữ ký.',
  'webhooks.urlHelp': 'Một địa chỉ https. Bên nhận phải trả lời mã 200 đến 299 trong vài giây.',
  'webhooks.eventsHelp':
    'Gõ một tên rồi nhấn Enter: * cho mọi sự kiện, crm.deal.won cho một sự kiện, crm.deal.* cho một nhóm.',
  'webhooks.secretTitle': 'Khóa bí mật để ký',
  'webhooks.secretHelp':
    'Hãy sao chép khóa này ngay và cất giữ cẩn thận. Khóa sẽ không hiện lại. Bên nhận dùng nó để kiểm tra chữ ký.',
  'webhooks.secretDone': 'Tôi đã sao chép',
  'webhooks.logTitle': 'Lần gửi',
  'webhooks.logHelp': 'Mọi lần thử gửi một sự kiện, mới nhất trước.',
  'webhooks.allEndpoints': 'Tất cả điểm nhận',
  'webhooks.logEmpty': 'Chưa có lần gửi nào',
  'webhooks.logEmptyHelp': 'Một lần thử sẽ hiện ở đây khi có sự kiện đến một điểm nhận.',
  'webhooks.loadMore': 'Tải thêm',
  'webhooks.event': 'Sự kiện',
  'webhooks.endpoint': 'Điểm nhận',
  'webhooks.attempt': 'Lần thử',
  'webhooks.status': 'Kết quả',
  'webhooks.status.success': 'Đã gửi',
  'webhooks.status.failed': 'Lỗi, sẽ thử lại',
  'webhooks.status.dead': 'Đã bỏ cuộc',
  'webhooks.code': 'Mã HTTP',
  'webhooks.duration': 'Thời gian',
  'webhooks.error': 'Lỗi',
  'webhooks.time': 'Lúc',
  'webhooks.codes.module.webhooks': 'Webhook',
  'webhooks.codes.permission.webhooks.manage': 'Quản lý điểm nhận webhook',
  'webhooks.codes.permission.webhooks.read': 'Xem điểm nhận webhook và các lần gửi',
};
