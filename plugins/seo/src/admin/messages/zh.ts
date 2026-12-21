/**
 * BieberKit
 *
 * @file        plugins/seo/src/admin/messages/zh.ts
 * @description Defines zh messages for the seo admin screen.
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

export const zh: Texts = {
  'seo.title': '搜索元数据',
  'seo.locale': '内容语言',
  'seo.slug': '已发布的路径标识',
  'seo.load': '加载元数据',
  'seo.metaTitle': '搜索标题',
  'seo.description': '描述',
  'seo.canonical': '规范网址',
  'seo.image': '社交分享图片网址',
  'seo.robots': '搜索索引',
  'seo.index': '允许索引',
  'seo.noindex': '禁止索引',
  'seo.automatic': '使用网站默认设置',
  'seo.save': '保存元数据',
  'seo.saved': '元数据已保存',
  'seo.retry': '重试',
  'seo.codes.module.seo': '搜索信息',
  'seo.codes.permission.seo.manage': '管理已发布的搜索元数据',
  'seo.codes.permission.seo.read': '查看已发布的搜索元数据',
  'seo.help': '帮助读者找到已发布页面，并设置它们在搜索中的显示方式。',
  'seo.selectTitle': '选择已发布内容',
  'seo.selectHelp': '先选择内容语言，再搜索已发布的页面或文章。',
  'seo.choose': '已发布内容',
  'seo.loading': '加载中…',
  'seo.noPublished': '没有匹配的已发布内容。请先发布页面或文章。',
  'seo.changeLanguage': '使用此语言',
  'seo.manual': '手动输入已发布路径',
  'seo.searchTitle': '搜索展示',
  'seo.searchHelp': '清晰的标题和描述能帮助读者决定是否打开页面。',
  'seo.titleHelp': '留空以使用页面标题。',
  'seo.descriptionHelp': '请为页面编写简短且有用的摘要。',
  'seo.preview': '搜索结果预览',
  'seo.previewTitle': '您的页面标题',
  'seo.previewDescription': '您的描述会显示在此处。搜索引擎可能选用不同文字。',
  'seo.social': '社交分享',
  'seo.socialHelp': '选择分享此页面时显示的图片。',
  'seo.advanced': '高级设置',
  'seo.advancedHelp': '除非此页面需要不同的规范地址或索引规则，否则请使用网站默认值。',
  'seo.listFailed': '无法加载已发布内容，请重试。',
  'seo.missing': '找不到已发布页面',
  'seo.missingHelp': '请检查内容语言和地址，或先发布此翻译，再编辑搜索信息。',
};
