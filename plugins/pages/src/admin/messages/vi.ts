/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/messages/vi.ts
 * @description Labels for the pages admin screen in vi.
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

import { organizationTexts } from './organization.ts';

export const vi: Texts = {
  ...organizationTexts.vi,
  'pages.title': 'Xuất bản nội dung',
  'pages.page': 'Trang',
  'pages.article': 'Bài viết',
  'pages.createPage': 'Trang mới',
  'pages.createArticle': 'Bài viết mới',
  'pages.name': 'Tiêu đề',
  'pages.locale': 'Ngôn ngữ',
  'pages.slug': 'Địa chỉ công khai',
  'pages.excerpt': 'Tóm tắt',
  'pages.content': 'Nội dung',
  'pages.load': 'Mở bản dịch',
  'pages.save': 'Lưu bản nháp',
  'pages.discard': 'Bỏ thay đổi',
  'pages.publish': 'Xuất bản',
  'pages.preview': 'Tạo liên kết xem trước',
  'pages.openPreview': 'Mở bản xem trước',
  'pages.empty': 'Chưa có nội dung',
  'pages.untitled': 'Chưa có tiêu đề',
  'pages.saved': 'Đã lưu bản nháp',
  'pages.published': 'Đã xuất bản',
  'pages.edit': 'Sửa',
  'pages.choose': 'Chọn nội dung để chỉnh sửa',
  'pages.retry': 'Thử lại',
  'pages.codes.module.pages': 'Nội dung',
  'pages.codes.module.categories': 'Danh mục',
  'pages.codes.module.tags': 'Thẻ',
  'pages.codes.permission.pages.read': 'Xem nội dung',
  'pages.codes.permission.pages.manage': 'Sửa nội dung',
  'pages.codes.permission.pages.publish': 'Xuất bản trang và bài viết',
  'pages.comments': 'Bình luận công khai',
  'pages.commentsAfterPublish': 'Xuất bản bài viết trước khi thêm bình luận công khai.',
  'pages.commentName': 'Tên hiển thị',
  'pages.commentBody': 'Bình luận',
  'pages.commentAdd': 'Thêm bình luận công khai',
  'pages.commentRemove': 'Xóa bình luận công khai',
  'pages.commentConfirm': 'Xóa bình luận công khai này?',
  'pages.taxonomyName': 'Tên',
  'pages.taxonomyView': 'Xem',
  'pages.taxonomyEmpty': 'Chưa gắn nội dung nào.',
  'pages.new': 'Tạo nội dung',
  'pages.create': 'Tạo bản nháp',
  'pages.cancel': 'Hủy',
  'pages.listHelp': 'Tìm trang và bài viết theo ngôn ngữ cần chỉnh sửa.',
  'pages.search': 'Tìm theo tiêu đề hoặc địa chỉ',
  'pages.kind': 'Loại nội dung',
  'pages.language': 'Ngôn ngữ nội dung',
  'pages.state': 'Trạng thái',
  'pages.status.missing': 'Chưa có bản dịch',
  'pages.status.draft': 'Bản nháp',
  'pages.status.published': 'Đã xuất bản',
  'pages.status.changed': 'Có sửa đổi chưa xuất bản',
  'pages.updated': 'Cập nhật',
  'pages.total': 'Số nội dung tìm thấy: {total}',
  'pages.emptyHelp': 'Thay đổi bộ lọc hoặc tạo nội dung mới.',
  'pages.editNamed': 'Chỉnh sửa {title}',
  'pages.viewNamed': 'Xem {title}',
  'pages.view': 'Xem',
  'pages.newLanguage': 'Bản nháp đầu tiên dùng ngôn ngữ {locale}.',
  'pages.editHelp': 'Đang làm việc với bản dịch {locale}.',
  'pages.all': 'Tất cả nội dung',
  'pages.createFailed': 'Không thể tạo nội dung.',
  'pages.creationRetry': 'Đã tạo nội dung. Hãy thử lưu lại bản nháp đầu tiên.',
  'pages.loadFailed': 'Không thể mở nội dung.',
  'pages.kindRequired': 'Chọn trang hoặc bài viết.',
  'pages.titleRequired': 'Nhập tiêu đề.',
  'pages.translation': 'Bản dịch',
  'pages.titlePlaceholder': 'Nhập tiêu đề',
  'pages.languageHelp':
    'Chỉ chọn được các ngôn ngữ mà site đang phục vụ. Hãy thêm ngôn ngữ vào site trước khi viết bằng ngôn ngữ đó.',
  'pages.noLanguages': 'Site chưa phục vụ ngôn ngữ nào.',
  'pages.unservedLanguage': 'Site không phục vụ {locale}, nên đang hiển thị {shown}.',
  'pages.unservedLanguageHelp':
    'Nội dung {locale} đã viết trước đó vẫn được lưu. Muốn làm việc với nó, hãy thêm ngôn ngữ này vào locales.supported trong bieberkit.config.ts và vào danh sách ngôn ngữ của site.',
  'pages.details': 'Chi tiết nội dung',
  'pages.detailsHelp': 'Đặt tên và địa chỉ cho bản dịch.',
  'pages.slugHelp': 'Để trống để tạo địa chỉ từ tiêu đề.',
  'pages.invalidTitleAddress': 'Nhập ít nhất một chữ cái hoặc chữ số để tạo địa chỉ công khai.',
  'pages.invalidSlug': 'Địa chỉ cần ít nhất một chữ cái hoặc chữ số.',
  'pages.excerptHelp': 'Tóm tắt ngắn để người đọc xem trước khi mở nội dung.',
  'pages.contentHelp': 'Viết và định dạng nội dung bản dịch.',
  'pages.delivery': 'Xem trước và xuất bản',
  'pages.pendingSave': 'Lưu các thay đổi trước khi xem trước hoặc xuất bản.',
  'pages.saveFirst': 'Lưu bản nháp trước khi xem trước hoặc xuất bản.',
  'pages.autosave': 'Tự động lưu',
  'pages.autosaving': 'Đang lưu…',
  'pages.autosavePending': 'Các thay đổi sẽ được tự động lưu trong giây lát.',
  'pages.savedAt': 'Đã lưu lúc {time}',
  'pages.pickImage': 'Chọn một hình ảnh',
  'pages.pickSearch': 'Tìm hình ảnh theo tên',
  'pages.pickEmpty': 'Hãy tải một hình lên thư viện và chọn Công khai: ai có địa chỉ đều xem được.',
  'pages.pickNone': 'Chưa có hình công khai',
  'pages.pickHelp': 'Các hình công khai và đã sẵn sàng trong thư viện. Trang sẽ giữ địa chỉ của hình.',
  'pages.pickBadAddress': 'Hình này không có địa chỉ mà trang có thể giữ. Hãy chọn hình khác.',
  'pages.pickFailed': 'Không đọc được thư viện phương tiện.',
  'pages.pickPrevious': 'Trước',
  'pages.pickNext': 'Sau',
  'pages.localDraft': 'Có bản nháp đã lưu trong trình duyệt này.',
  'pages.restoreDraft': 'Khôi phục bản nháp',
  'pages.discardDraft': 'Bỏ bản nháp cục bộ',
  'pages.saveFailed': 'Không thể lưu bản nháp.',
  'pages.previewFailed': 'Không thể tạo liên kết xem trước.',
  'pages.publishFailed': 'Không thể xuất bản nội dung.',
  'pages.confirmPublish': 'Xuất bản bản dịch này?',
  'pages.publishTarget': 'Xuất bản “{title}” bằng ngôn ngữ {locale} lên trang công khai.',
};
