/**
 * BieberKit
 *
 * @file        plugins/menus/src/admin/messages/vi.ts
 * @description Defines vi messages for the menus admin screen.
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
  'menus.title': 'Menu chính',
  'menus.locale': 'Ngôn ngữ nội dung',
  'menus.load': 'Tải menu',
  'menus.label': 'Nhãn liên kết',
  'menus.href': 'Đường dẫn trên trang',
  'menus.add': 'Thêm liên kết',
  'menus.remove': 'Xóa',
  'menus.up': 'Chuyển lên',
  'menus.down': 'Chuyển xuống',
  'menus.save': 'Lưu menu',
  'menus.saved': 'Đã lưu menu',
  'menus.empty': 'Menu này chưa có liên kết',
  'menus.retry': 'Thử lại',
  'menus.codes.module.menus': 'Menu',
  'menus.codes.permission.menus.manage': 'Quản lý menu công khai',
  'menus.codes.permission.menus.read': 'Xem menu công khai',
  'menus.description': 'Sắp xếp các liên kết giúp người đọc khám phá website.',
  'menus.localeHelp': 'Mỗi ngôn ngữ nội dung có một menu riêng. Lưu thay đổi trước khi chuyển.',
  'menus.localeInvalid': 'Nhập mã ngôn ngữ như en hoặc vi.',
  'menus.links': 'Liên kết menu',
  'menus.linksHelp': 'Liên kết xuất hiện theo thứ tự này. Dùng nhãn ngắn, dễ hiểu về trang đích.',
  'menus.emptyHelp': 'Thêm liên kết để giúp người đọc khám phá website.',
  'menus.item': 'Liên kết {number}',
  'menus.pathHelp': 'Dùng đường dẫn bắt đầu bằng / hoặc địa chỉ bảo mật https://.',
  'menus.upNamed': 'Di chuyển lên: {name}',
  'menus.downNamed': 'Di chuyển xuống: {name}',
  'menus.removeNamed': 'Xóa: {name}',
};
