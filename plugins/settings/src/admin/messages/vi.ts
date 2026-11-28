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
  'settings.scope.global': 'Toàn hệ thống',
  'settings.scope.tenant': 'Theo từng tenant',
  'settings.default': 'Giá trị mặc định',
  'settings.changed': 'Đã thay đổi',
  'settings.save': 'Lưu',
  'settings.save.named': 'Lưu {name}',
  'settings.saved': 'Đã lưu',
  'settings.reset': 'Đặt lại',
  'settings.reset.named': 'Đặt lại {name}',
  'settings.reset.ask': 'Trở về giá trị mặc định?',
  'settings.reset.done': 'Đã trở về mặc định',
  'settings.secret.stored': 'Đã lưu giá trị. Gõ để thay thế.',
  'settings.secret.none': 'Chưa lưu giá trị',
  'settings.onePerLine': 'Mỗi dòng một mục.',
  'settings.badJson': 'Đây không phải JSON hợp lệ.',
  'settings.export': 'Xuất',
  'settings.import': 'Nhập',
  'settings.import.title': 'Nhập cài đặt',
  'settings.import.help': 'Chọn tệp đã xuất. Bạn xem trước thay đổi rồi mới lưu.',
  'settings.import.file': 'Tệp',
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
  'settings.codes.module.settings': 'Cài đặt',
  'settings.codes.permission.settings.read': 'Xem cài đặt',
  'settings.codes.permission.settings.manage': 'Thay đổi cài đặt',
};
