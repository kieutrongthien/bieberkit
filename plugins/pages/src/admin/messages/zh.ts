/**
 * BieberKit
 *
 * @file        plugins/pages/src/admin/messages/zh.ts
 * @description Labels for the pages admin screen in zh.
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

export const zh: Texts = {
  ...organizationTexts.zh,
  'pages.title': '内容发布',
  'pages.page': '页面',
  'pages.article': '文章',
  'pages.createPage': '新建页面',
  'pages.createArticle': '新建文章',
  'pages.name': '标题',
  'pages.locale': '语言',
  'pages.slug': '公开地址',
  'pages.excerpt': '摘要',
  'pages.content': '内容',
  'pages.load': '打开译文',
  'pages.save': '保存草稿',
  'pages.discard': '放弃更改',
  'pages.publish': '发布',
  'pages.preview': '创建预览链接',
  'pages.openPreview': '打开预览',
  'pages.empty': '暂无内容',
  'pages.untitled': '未命名',
  'pages.saved': '草稿已保存',
  'pages.published': '已发布',
  'pages.edit': '编辑',
  'pages.choose': '选择要编辑的内容',
  'pages.retry': '重试',
  'pages.codes.module.pages': '内容',
  'pages.codes.module.categories': '分类',
  'pages.codes.module.tags': '标签',
  'pages.codes.permission.pages.read': '查看内容',
  'pages.codes.permission.pages.manage': '编辑内容',
  'pages.codes.permission.pages.publish': '发布页面和文章',
  'pages.comments': '公开评论',
  'pages.commentsAfterPublish': '请先发布文章，再添加公开评论。',
  'pages.commentName': '显示名称',
  'pages.commentBody': '评论',
  'pages.commentAdd': '添加公开评论',
  'pages.commentRemove': '删除公开评论',
  'pages.commentConfirm': '是否删除此公开评论？',
  'pages.taxonomyName': '名称',
  'pages.taxonomyView': '查看',
  'pages.taxonomyEmpty': '尚未关联任何内容。',
  'pages.new': '新建出版内容',
  'pages.create': '创建草稿',
  'pages.cancel': '取消',
  'pages.listHelp': '按要编辑的语言查找页面和文章。',
  'pages.search': '搜索标题或地址',
  'pages.kind': '类型',
  'pages.language': '内容语言',
  'pages.state': '状态',
  'pages.status.missing': '缺少翻译',
  'pages.status.draft': '草稿',
  'pages.status.published': '已发布',
  'pages.status.changed': '有未发布的更改',
  'pages.updated': '更新时间',
  'pages.total': '找到 {total} 条出版内容',
  'pages.emptyHelp': '更改筛选条件或新建内容。',
  'pages.editNamed': '编辑 {title}',
  'pages.viewNamed': '查看 {title}',
  'pages.view': '查看',
  'pages.newLanguage': '首个草稿的语言为 {locale}。',
  'pages.editHelp': '正在处理 {locale} 翻译。',
  'pages.all': '所有出版内容',
  'pages.createFailed': '无法创建出版内容。',
  'pages.creationRetry': '已创建内容。请重试保存首个草稿。',
  'pages.loadFailed': '无法打开出版内容。',
  'pages.kindRequired': '请选择页面或文章。',
  'pages.titleRequired': '请输入标题。',
  'pages.translation': '翻译',
  'pages.titlePlaceholder': '输入标题',
  'pages.languageHelp': '只能选择站点提供的语言。要用其他语言撰写，请先把该语言添加到站点。',
  'pages.noLanguages': '站点未提供任何语言。',
  'pages.unservedLanguage': '站点未提供 {locale}，因此显示 {shown}。',
  'pages.unservedLanguageHelp':
    '之前用 {locale} 撰写的内容仍会保留。若要继续编辑，请把该语言添加到 bieberkit.config.ts 的 locales.supported 以及站点的语言列表。',
  'pages.details': '出版内容详情',
  'pages.detailsHelp': '设置此翻译的名称和查找方式。',
  'pages.slugHelp': '留空时根据标题生成地址。',
  'pages.invalidTitleAddress': '请至少输入一个字母或数字，用于生成公开地址。',
  'pages.invalidSlug': '地址至少需要包含一个字母或数字。',
  'pages.excerptHelp': '读者打开内容前可看到的简短摘要。',
  'pages.contentHelp': '撰写并设置此翻译正文的格式。',
  'pages.delivery': '预览和发布',
  'pages.pendingSave': '请先保存更改，再预览或发布。',
  'pages.saveFirst': '请先保存草稿，再预览或发布。',
  'pages.autosave': '自动保存',
  'pages.autosaving': '正在保存…',
  'pages.autosavePending': '更改将在稍后自动保存。',
  'pages.savedAt': '已于 {time} 保存',
  'pages.pickImage': '选择图片',
  'pages.pickSearch': '按名称搜索图片',
  'pages.pickEmpty': '请在媒体库上传图片并选择“公开”：任何有地址的人都能查看。',
  'pages.pickNone': '没有公开的图片',
  'pages.pickHelp': '媒体库中已就绪且公开的图片。页面会保存图片的地址。',
  'pages.pickBadAddress': '这张图片没有页面可保存的地址，请选择其他图片。',
  'pages.pickFailed': '无法读取媒体库。',
  'pages.pickPrevious': '上一页',
  'pages.pickNext': '下一页',
  'pages.localDraft': '此浏览器中有已保存的草稿。',
  'pages.restoreDraft': '恢复草稿',
  'pages.discardDraft': '丢弃本地草稿',
  'pages.saveFailed': '无法保存草稿。',
  'pages.previewFailed': '无法创建预览链接。',
  'pages.publishFailed': '无法发布内容。',
  'pages.confirmPublish': '发布此翻译？',
  'pages.publishTarget': '将“{title}”的 {locale} 版本发布到公开网站。',
};
