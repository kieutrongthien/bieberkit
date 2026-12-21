/**
 * BieberKit
 *
 * @file        registry/admin/src/blocks/import-page/messages.ts
 * @description The texts of the import page in English, Vietnamese and Chinese. Keys begin with app., the name of the admin part of a project (UI-05).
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

export const en: Texts = {
  'app.importPage.title': 'Import data',
  'app.importPage.help':
    'Choose the kind of data, then a CSV or XLSX file. You see the problems before anything is saved.',
  'app.importPage.empty': 'There is nothing that you can import.',
  'app.importPage.emptyHelp': 'You need the right to create the records of a kind to import them.',
};

export const vi: Texts = {
  'app.importPage.title': 'Nhập dữ liệu',
  'app.importPage.help':
    'Chọn loại dữ liệu, rồi chọn tệp CSV hoặc XLSX. Bạn thấy các lỗi trước khi lưu bất cứ điều gì.',
  'app.importPage.empty': 'Bạn chưa có gì để nhập.',
  'app.importPage.emptyHelp': 'Bạn cần quyền tạo bản ghi của một loại thì mới nhập được loại đó.',
};

export const zh: Texts = {
  'app.importPage.title': '导入数据',
  'app.importPage.help': '选择数据类型，再选择 CSV 或 XLSX 文件。保存之前您会先看到问题。',
  'app.importPage.empty': '没有您可以导入的内容。',
  'app.importPage.emptyHelp': '您需要有创建某类记录的权限，才能导入该类记录。',
};
