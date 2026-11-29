/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/messages/vi.ts
 * @description The Vietnamese texts of the control of a file (UI-05).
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
  'media.file.type': 'Tệp này không thuộc loại mà trường chấp nhận: {types}',
  'media.file.empty': 'Tệp rỗng',
  'media.file.noSigning': 'Kho lưu trữ không nhận tệp tải lên từ trình duyệt. Hãy dùng ổ S3 cho tệp.',
  'media.file.failed': 'Không gửi được tệp',
  'media.file.sending': 'Đang gửi',
  'media.file.remove': 'Gỡ',
  'media.file.removeNamed': 'Gỡ tệp của {name}',
  'media.nav': 'Thư viện tệp',
  'media.any': 'tất cả',
  'media.search': 'Tìm theo tên tệp',
  'media.loadError': 'Không tải được danh sách tệp',
  'media.column.name': 'Tệp',
  'media.column.kind': 'Loại',
  'media.column.size': 'Dung lượng',
  'media.column.status': 'Trạng thái',
  'media.column.visibility': 'Quyền truy cập',
  'media.column.added': 'Ngày thêm',
  'media.kind.image': 'Ảnh',
  'media.kind.video': 'Video',
  'media.kind.audio': 'Âm thanh',
  'media.kind.document': 'Tài liệu',
  'media.kind.other': 'Khác',
  'media.status.pending': 'Chờ tải lên',
  'media.status.ready': 'Sẵn sàng',
  'media.status.rejected': 'Bị từ chối',
  'media.visibility.private': 'Riêng tư',
  'media.visibility.public': 'Công khai',
  'media.upload': 'Tải tệp lên',
  'media.upload.visibility': 'Quyền truy cập của tệp mới',
  'media.upload.limit': 'Mỗi tệp tối đa {size}.',
  'media.upload.used': 'Đã dùng {used}.',
  'media.upload.types': 'Loại cho phép: {types}.',
  'media.upload.empty': 'Tệp rỗng',
  'media.upload.type': 'Không cho phép loại tệp này',
  'media.upload.size': 'Lớn hơn {size}',
  'media.upload.failed': 'Các tệp sau chưa được tải lên',
  'media.folder.where': 'Thư mục',
  'media.folder.all': 'Tất cả tệp',
  'media.folder.open': 'Mở thư mục {name}',
  'media.folder.new': 'Thư mục mới',
  'media.folder.rename': 'Đổi tên thư mục',
  'media.folder.delete': 'Xóa thư mục',
  'media.folder.deleted': 'Đã xóa thư mục',
  'media.folder.name': 'Tên thư mục',
  'media.file.title': 'Tệp',
  'media.missing': 'Tệp này không tồn tại',
  'media.download': 'Tải xuống',
  'media.move': 'Di chuyển',
  'media.move.to': 'Chuyển đến: {name}',
  'media.move.up': 'Lên một cấp',
  'media.move.here': 'Chuyển vào đây',
  'media.moved': 'Đã di chuyển tệp',
  'media.delete': 'Xóa',
  'media.deleted': 'Đã xóa tệp',
  'media.alt': 'Văn bản thay thế',
  'media.altHelp': 'Mô tả nội dung ảnh cho người không nhìn được.',
  'media.description': 'Mô tả',
  'media.save': 'Lưu',
  'media.saved': 'Đã lưu',
  'media.upload.held': 'Đã dùng {used} trên {quota}.',
  'media.upload.quota': 'Vượt quá hạn mức',
  'media.pageHelp': 'Tệp và hình ảnh của ứng dụng.',
  'media.files': 'Tệp',
  'media.none': 'Chưa có tệp nào ở đây',
  'media.noneText': 'Thả tệp vào đây, hoặc chọn ở phía trên.',
  'media.noMatch': 'Không có tệp nào khớp',
  'media.noMatchText': 'Đổi hoặc xóa bộ lọc.',
  'media.retry': 'Thử lại',
  'media.view': 'Cách hiển thị tệp',
  'media.view.grid': 'Lưới',
  'media.view.list': 'Danh sách',
  'media.choose': 'Chọn {name}',
  'media.upload.drop': 'Thả tệp vào bất kỳ đâu trong thư viện, hoặc chọn tệp',
  'media.upload.as.private': 'Tệp mới: riêng tư',
  'media.upload.as.public': 'Tệp mới: công khai',
  'media.upload.clear': 'Xóa danh sách tải lên',
  'media.upload.progress': 'Các tệp đang tải lên',
  'media.upload.progressOf': 'Tiến độ của {name}',
  'media.visibility.private.help': 'Riêng tư: chỉ người được xem thư viện',
  'media.visibility.public.help': 'Công khai: bất kỳ ai có địa chỉ',
  'media.technical.id': 'Mã tệp',
  'media.technical.type': 'Kiểu nội dung',
  'media.bulk.noAnswer': 'Máy chủ không trả lời',
  'media.bulk.deleteTitle': 'Xóa {count} tệp?',
  'media.bulk.deleteText': 'Những nơi đang dùng tệp đã xóa sẽ không còn hiển thị tệp đó.',
  'media.deleteAsk': 'Xóa “{name}”?',
  'media.folder.deleteAsk': 'Xóa thư mục “{name}”?',
  'media.folder.deleteText': 'Chỉ xóa được thư mục trống.',
  'media.home.title': 'Dung lượng đã dùng',
  'media.home.used': 'Đã dùng',
  'media.home.quota': 'Hạn mức',
  'media.home.share': 'Tỷ lệ hạn mức đã dùng',
  'media.home.open': 'Mở thư viện',
  'media.codes.module.media': 'Thư viện tệp',
  'media.codes.permission.media.read': 'Xem và tải tệp xuống',
  'media.codes.permission.media.upload': 'Tải tệp lên',
  'media.codes.permission.media.manage': 'Sắp xếp và xóa tệp',
  'media.codes.audit.media.file.created': 'đã thêm một tệp',
  'media.codes.audit.media.file.confirmed': 'đã tải xong một tệp',
  'media.codes.audit.media.file.rejected': 'bị từ chối một tệp tải lên',
  'media.codes.audit.media.file.downloaded': 'đã tải xuống một tệp',
  'media.codes.audit.media.file.updated': 'đã sửa thông tin một tệp',
  'media.codes.audit.media.file.deleted': 'đã xóa một tệp',
  'media.codes.audit.media.file.expired': 'đã xóa một lượt tải lên bị bỏ dở',
  'media.codes.audit.media.file.resized': 'đã tạo các cỡ nhỏ của một ảnh',
  'media.codes.audit.media.folder.created': 'đã thêm một thư mục',
  'media.codes.audit.media.folder.renamed': 'đã đổi tên một thư mục',
  'media.codes.audit.media.folder.moved': 'đã chuyển một thư mục',
  'media.codes.audit.media.folder.deleted': 'đã xóa một thư mục',
  'media.codes.entity.media.Media': 'Tệp',
  'media.codes.entity.media.Folder': 'Thư mục',
};
