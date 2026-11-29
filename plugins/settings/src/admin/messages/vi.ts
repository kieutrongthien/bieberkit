/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/messages/vi.ts
 * @description The Vietnamese texts of the settings screen (UI-05).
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
  'settings.nav': 'Cài đặt',
  'settings.loadError': 'Không tải được cài đặt',
  'settings.none': 'Chưa có cài đặt nào được khai báo.',
  'settings.group.general': 'Chung',
  'settings.group.security': 'Bảo mật',
  'settings.group.appearance': 'Giao diện',
  'settings.group.appearance.help': 'Tên, logo, màu và ngôn ngữ mà mọi người nhìn thấy.',
  'settings.group.media': 'Tệp',
  'settings.group.media.help': 'Những gì được tải lên thư viện và cách lưu giữ.',
  'settings.group.users': 'Người dùng',
  'settings.group.users.help': 'Lời mời.',
  'settings.group.notifications': 'Thông báo',
  'settings.group.notifications.help': 'Thời gian lưu giữ, và có được gửi qua email hay không.',
  'settings.group.audit-log': 'Nhật ký',
  'settings.group.audit-log.help': 'Xuất bản ghi các thao tác.',
  'settings.group.transfer': 'Nhập và xuất',
  'settings.group.transfer.help': 'Giới hạn của các tệp dữ liệu.',
  'settings.codes.value.project': 'Theo dự án',
  'settings.codes.value.light': 'Sáng',
  'settings.codes.value.dark': 'Tối',
  'settings.codes.value.system': 'Theo thiết bị',
  'settings.codes.value.webp': 'WebP',
  'settings.codes.value.avif': 'AVIF',
  'settings.scope.global': 'Toàn hệ thống',
  'settings.scope.tenant': 'Theo từng tenant',
  'settings.changed': 'Đã thay đổi',
  'settings.saved': 'Đã lưu',
  'settings.reset': 'Đặt lại',
  'settings.reset.named': 'Đặt lại {name}',
  'settings.reset.done': 'Đã trở về mặc định',
  'settings.secret.stored': 'Đã lưu giá trị. Gõ để thay thế.',
  'settings.secret.none': 'Chưa lưu giá trị',
  'settings.onePerLine': 'Mỗi dòng một mục.',
  'settings.badJson': 'Đây không phải JSON hợp lệ.',
  'settings.export': 'Xuất',
  'settings.import': 'Nhập',
  'settings.import.title': 'Nhập cài đặt',
  'settings.import.help': 'Chọn tệp đã xuất. Bạn xem trước thay đổi rồi mới lưu.',
  'settings.import.unreadable': 'Tệp này không phải bản xuất cài đặt.',
  'settings.import.refused': 'Còn mục không hợp lệ thì không nhập gì cả.',
  'settings.import.report': 'Những thay đổi sẽ có',
  'settings.import.nothing': 'Tệp không có cài đặt nào.',
  'settings.import.setting': 'Cài đặt',
  'settings.import.change': 'Kết quả',
  'settings.import.why': 'Lý do',
  'settings.import.result.created': 'thêm mới',
  'settings.import.result.updated': 'thay đổi',
  'settings.import.result.unchanged': 'không đổi',
  'settings.import.result.skipped': 'bỏ qua',
  'settings.import.result.invalid': 'không hợp lệ',
  'settings.import.apply': 'Áp dụng',
  'settings.import.done': 'Đã nhập cài đặt',
  'settings.description': 'Cách ứng dụng hoạt động. Thay đổi có hiệu lực khi bạn lưu.',
  'settings.group.general.help': 'Tên của ứng dụng và những gì áp dụng cho mọi người.',
  'settings.group.security.help': 'Cách mọi người đăng nhập và duy trì đăng nhập bao lâu.',
  'settings.retry': 'Thử lại',
  'settings.notSaved': '{count} cài đặt chưa được lưu. Lý do ghi phía trên từng cài đặt.',
  'settings.reset.ask': 'Đặt lại {name}?',
  'settings.reset.text': 'Giá trị đã lưu bị xóa và giá trị mặc định được áp dụng.',
  'settings.import.drop': 'Thả tệp đã xuất vào đây, hoặc chọn tệp',
  'settings.import.choose': 'Chọn tệp',
  'settings.codes.value.en': 'English',
  'settings.codes.value.vi': 'Tiếng Việt',
  'settings.codes.value.zh': '中文',
  'settings.codes.module.settings': 'Cài đặt',
  'settings.codes.permission.settings.read': 'Xem cài đặt',
  'settings.codes.permission.settings.manage': 'Thay đổi cài đặt',
  'settings.codes.audit.settings.setting.updated': 'đã đổi một cài đặt',
  'settings.codes.audit.settings.setting.reset': 'đã đặt một cài đặt về mặc định',
  'settings.codes.entity.settings.Setting': 'Cài đặt',
};
