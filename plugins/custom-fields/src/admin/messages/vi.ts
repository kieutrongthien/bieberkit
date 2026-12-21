/**
 * BieberKit
 *
 * @file        plugins/custom-fields/src/admin/messages/vi.ts
 * @description Vietnamese texts of the custom-fields admin, with the same keys as English (UI-05).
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
  'custom-fields.title': 'Trường tùy chỉnh',
  'custom-fields.help':
    'Thêm trường cho một loại bản ghi mà không cần viết mã. Giá trị được lưu cùng bản ghi và được kiểm tra mỗi lần lưu.',
  'custom-fields.entity': 'Loại bản ghi',
  'custom-fields.new': 'Trường mới',
  'custom-fields.edit': 'Sửa',
  'custom-fields.archive': 'Lưu trữ',
  'custom-fields.purge': 'Xóa các giá trị',
  'custom-fields.cancel': 'Hủy',
  'custom-fields.name': 'Tên',
  'custom-fields.key': 'Khóa',
  'custom-fields.keyHelp': 'Chữ cái và chữ số, bắt đầu bằng chữ thường, ví dụ customerRef. Không thể đổi sau này.',
  'custom-fields.keyRule': 'Dùng 1 đến 40 chữ cái và chữ số, bắt đầu bằng chữ thường.',
  'custom-fields.type': 'Kiểu',
  'custom-fields.types.text': 'Văn bản',
  'custom-fields.types.number': 'Số',
  'custom-fields.types.date': 'Ngày',
  'custom-fields.types.boolean': 'Có hoặc không',
  'custom-fields.types.select': 'Một trong danh sách',
  'custom-fields.options': 'Các lựa chọn',
  'custom-fields.optionsHelp': 'Nhập một lựa chọn rồi nhấn Enter. Tối đa 50 lựa chọn.',
  'custom-fields.labelEn': 'Tên bằng tiếng Anh',
  'custom-fields.labelVi': 'Tên bằng tiếng Việt',
  'custom-fields.labelZh': 'Tên bằng tiếng Trung',
  'custom-fields.required': 'Bắt buộc',
  'custom-fields.requiredHelp': 'Chưa thể lưu bản ghi khi trường này chưa có giá trị.',
  'custom-fields.position': 'Thứ tự',
  'custom-fields.positionHelp': 'Trường có số nhỏ hơn đứng trước.',
  'custom-fields.yes': 'Có',
  'custom-fields.no': 'Không',
  'custom-fields.state': 'Trạng thái',
  'custom-fields.stateActive': 'Đang dùng',
  'custom-fields.stateArchived': 'Đã lưu trữ',
  'custom-fields.empty': 'Chưa có trường tùy chỉnh',
  'custom-fields.emptyHelp': 'Thêm một trường để loại bản ghi này lưu thêm một thông tin.',
  'custom-fields.noEntities': 'Chưa có bản ghi nào dùng trường tùy chỉnh',
  'custom-fields.noEntitiesHelp':
    'Một module bật trường tùy chỉnh cho bản ghi của nó bằng customFields({ entity }) trong extends.',
  'custom-fields.formTitle': 'Một trường của bản ghi',
  'custom-fields.formHelp': 'Khóa và kiểu được đặt bây giờ và không thể đổi sau khi tạo trường.',
  'custom-fields.formHelpFixed': 'Không thể đổi khóa và kiểu vì các giá trị đã được lưu theo chúng.',
  'custom-fields.saved': 'Đã lưu trường',
  'custom-fields.archived': 'Đã lưu trữ trường. Các giá trị vẫn nằm trong bản ghi.',
  'custom-fields.purging': 'Đang xóa các giá trị khỏi bản ghi.',
  'custom-fields.leave': 'Bạn có thay đổi chưa lưu. Rời khỏi trang này?',
  'custom-fields.confirmArchive':
    'Lưu trữ {name}? Bản ghi vẫn giữ giá trị của trường và trường không còn được yêu cầu nữa.',
  'custom-fields.confirmPurge': 'Xóa giá trị của {name} khỏi mọi bản ghi, rồi xóa trường? Không thể hoàn tác.',
  'custom-fields.control.failed': 'Không đọc được các trường tùy chỉnh.',
  'custom-fields.control.none': 'Bản ghi này chưa có trường tùy chỉnh.',
  'custom-fields.control.kept': '{key} (đã lưu trữ): {value}',
  'custom-fields.codes.module.custom-fields': 'Trường tùy chỉnh',
  'custom-fields.codes.permission.custom-fields.manage': 'Quản lý trường tùy chỉnh',
  'custom-fields.codes.permission.custom-fields.read': 'Xem các trường tùy chỉnh của bản ghi',
};
