/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/messages/organization.ts
 * @description Provides localized taxonomy and public comment guidance for the CMS.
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

import type { Locale, Texts } from '@bieberkit/admin-core';

export const organizationTexts: Readonly<Record<Locale, Texts>> = {
  en: {
    'pages.organization.new': 'New {name}',
    'pages.organization.cancel': 'Cancel',
    'pages.organization.save': 'Save',
    'pages.organization.saved': 'Changes saved',
    'pages.organization.removed': 'Removed',
    'pages.organization.leave': 'You have unsaved changes. Leave this page?',
    'pages.organization.description': 'Organize pages and articles so readers can find related content.',
    'pages.organization.empty': 'No {name} yet',
    'pages.organization.emptyHelp': 'Create a term, then choose the pages and articles that belong to it.',
    'pages.organization.identity': 'Name and address',
    'pages.organization.identityHelp':
      'Use a clear name and a short address with lowercase letters, numbers and hyphens.',
    'pages.organization.assignments': 'Assigned content',
    'pages.organization.assignmentsHelp': 'Choose the pages and articles that use this term.',
    'pages.organization.slugHelp': 'For example: product-updates.',
    'pages.organization.delete': 'Delete',
    'pages.organization.confirm': 'Delete {name}?',
    'pages.organization.deleteHelp': 'This removes the term and its assignments. Your pages and articles are kept.',
    'pages.organization.retry': 'Try again',
    'pages.organization.reload': 'Reload latest version',
    'pages.organization.conflict': 'Someone changed this term. Copy your changes before reloading the latest version.',
    'pages.organization.view': 'View',
    'pages.organization.missing': 'No content assigned',
    'pages.organization.search': 'Search publications',
    'pages.organization.commentsHelp': 'These comments are visible to everyone on the published article.',
    'pages.organization.commentsEmpty': 'No public comments yet',
    'pages.organization.commentConfirm': 'Remove this comment: {name}?',
    'pages.organization.anonymous': 'Anonymous',
    'pages.organization.commentSaved': 'Public comment added',
    'pages.organization.commentRemoved': 'Public comment removed',
    'pages.organization.publications': 'Pages and articles',
    'pages.organization.loading': 'Loading…',
  },
  vi: {
    'pages.organization.new': 'Thêm {name}',
    'pages.organization.cancel': 'Hủy',
    'pages.organization.save': 'Lưu',
    'pages.organization.saved': 'Đã lưu thay đổi',
    'pages.organization.removed': 'Đã xóa',
    'pages.organization.leave': 'Bạn có thay đổi chưa lưu. Rời trang này?',
    'pages.organization.description': 'Phân loại trang và bài viết để người đọc tìm nội dung liên quan.',
    'pages.organization.empty': 'Chưa có {name}',
    'pages.organization.emptyHelp': 'Tạo mục phân loại rồi chọn trang và bài viết thuộc mục đó.',
    'pages.organization.identity': 'Tên và đường dẫn',
    'pages.organization.identityHelp': 'Dùng tên dễ hiểu và đường dẫn ngắn gồm chữ thường, số, dấu gạch ngang.',
    'pages.organization.assignments': 'Nội dung được gán',
    'pages.organization.assignmentsHelp': 'Chọn các trang và bài viết dùng mục phân loại này.',
    'pages.organization.slugHelp': 'Ví dụ: tin-san-pham.',
    'pages.organization.delete': 'Xóa',
    'pages.organization.confirm': 'Xóa {name}?',
    'pages.organization.deleteHelp': 'Thao tác xóa mục phân loại và các liên kết gán. Trang và bài viết vẫn được giữ.',
    'pages.organization.retry': 'Thử lại',
    'pages.organization.reload': 'Tải phiên bản mới nhất',
    'pages.organization.conflict': 'Mục này đã được người khác sửa. Sao chép thay đổi của bạn trước khi tải lại.',
    'pages.organization.view': 'Xem',
    'pages.organization.missing': 'Chưa có nội dung được gán',
    'pages.organization.search': 'Tìm trang và bài viết',
    'pages.organization.commentsHelp': 'Bình luận này hiển thị công khai trong bài viết đã xuất bản.',
    'pages.organization.commentsEmpty': 'Chưa có bình luận công khai',
    'pages.organization.commentConfirm': 'Xóa bình luận này: {name}?',
    'pages.organization.anonymous': 'Ẩn danh',
    'pages.organization.commentSaved': 'Đã thêm bình luận công khai',
    'pages.organization.commentRemoved': 'Đã xóa bình luận công khai',
    'pages.organization.publications': 'Trang và bài viết',
    'pages.organization.loading': 'Đang tải…',
  },
  zh: {
    'pages.organization.new': '新建{name}',
    'pages.organization.cancel': '取消',
    'pages.organization.save': '保存',
    'pages.organization.saved': '更改已保存',
    'pages.organization.removed': '已删除',
    'pages.organization.leave': '有未保存的更改。离开此页面？',
    'pages.organization.description': '整理页面和文章，帮助读者查找相关内容。',
    'pages.organization.empty': '暂无{name}',
    'pages.organization.emptyHelp': '创建分类项后，选择属于它的页面和文章。',
    'pages.organization.identity': '名称和地址',
    'pages.organization.identityHelp': '使用清晰的名称，以及包含小写字母、数字和连字符的简短地址。',
    'pages.organization.assignments': '关联内容',
    'pages.organization.assignmentsHelp': '选择使用此分类项的页面和文章。',
    'pages.organization.slugHelp': '例如：product-updates。',
    'pages.organization.delete': '删除',
    'pages.organization.confirm': '删除{name}？',
    'pages.organization.deleteHelp': '这将移除分类项及其关联。页面和文章会保留。',
    'pages.organization.retry': '重试',
    'pages.organization.reload': '重新加载最新版本',
    'pages.organization.conflict': '此项已被其他人修改。重新加载前请复制您的更改。',
    'pages.organization.view': '查看',
    'pages.organization.missing': '暂无关联内容',
    'pages.organization.search': '搜索页面和文章',
    'pages.organization.commentsHelp': '这些评论会公开显示在已发布的文章中。',
    'pages.organization.commentsEmpty': '暂无公开评论',
    'pages.organization.commentConfirm': '删除此评论：{name}？',
    'pages.organization.anonymous': '匿名',
    'pages.organization.commentSaved': '已添加公开评论',
    'pages.organization.commentRemoved': '已删除公开评论',
    'pages.organization.publications': '页面和文章',
    'pages.organization.loading': '加载中…',
  },
};
