/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/messages/vi.ts
 * @description The Vietnamese texts of the history tab (UI-05).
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
  'audit-log.history': 'Lịch sử',
  'audit-log.none': 'Chưa ghi nhận gì cho dòng này',
  'audit-log.denied': 'Bạn không được xem lịch sử',
  'audit-log.nav': 'Nhật ký kiểm toán',
  'audit-log.tab.entries': 'Bản ghi',
  'audit-log.tab.holds': 'Lệnh lưu giữ',
  'audit-log.column.action': 'Thao tác',
  'audit-log.column.at': 'Thời điểm',
  'audit-log.column.who': 'Người thực hiện',
  'audit-log.column.entity': 'Đối tượng',
  'audit-log.recordId': 'Mã bản ghi',
  'audit-log.actorId': 'Mã người dùng',
  'audit-log.requestId': 'Mã yêu cầu',
  'audit-log.reason': 'Lý do',
  'audit-log.changed': 'Trường đã đổi',
  'audit-log.data': 'Dữ liệu ghi lại',
  'audit-log.system': 'Hệ thống',
  'audit-log.entry': 'Bản ghi',
  'audit-log.missing': 'Bản ghi này không tồn tại',
  'audit-log.noEntries': 'Không có bản ghi nào khớp.',
  'audit-log.loadError': 'Không tải được nhật ký',
  'audit-log.filter.from': 'Từ',
  'audit-log.filter.to': 'Đến',
  'audit-log.filter.apply': 'Lọc',
  'audit-log.filter.clear': 'Xoá lọc',
  'audit-log.filter.id': 'Đây không phải mã hợp lệ.',
  'audit-log.export.csv': 'Xuất CSV',
  'audit-log.export.ndjson': 'Xuất NDJSON',
  'audit-log.hold.show': 'Hiển thị lệnh nào',
  'audit-log.hold.active': 'Đang hiệu lực',
  'audit-log.hold.released': 'Đã gỡ',
  'audit-log.hold.all': 'Tất cả',
  'audit-log.hold.none': 'Không có lệnh nào.',
  'audit-log.hold.what': 'Giữ lại',
  'audit-log.hold.since': 'Từ ngày',
  'audit-log.hold.state': 'Trạng thái',
  'audit-log.hold.place': 'Đặt lệnh lưu giữ',
  'audit-log.hold.placed': 'Đã đặt lệnh lưu giữ',
  'audit-log.hold.help': 'Chỉ ra thứ cần giữ: một đối tượng, một bản ghi của nó, hoặc thao tác của một người dùng.',
  'audit-log.hold.release': 'Gỡ',
  'audit-log.hold.release.named': 'Gỡ: {name}',
  'audit-log.hold.releaseAsk': 'Gỡ lệnh này? Dữ liệu được giữ có thể bị xoá.',
  'audit-log.hold.releasedNote': 'Đã gỡ lệnh lưu giữ',
  'audit-log.codes.module.audit-log': 'Nhật ký hoạt động',
  'audit-log.codes.permission.audit-log.read': 'Xem nhật ký hoạt động',
  'audit-log.codes.permission.audit-log.export': 'Xuất nhật ký hoạt động',
  'audit-log.codes.permission.audit-log.hold': 'Đặt và gỡ lệnh giữ bản ghi',
};
