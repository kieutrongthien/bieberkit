/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/messages/zh.ts
 * @description The Chinese texts of the control of a file (UI-05).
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

export const zh: Readonly<Record<MessageKey, string>> = {
  'media.file.type': '该文件不是此字段接受的类型：{types}',
  'media.file.empty': '文件为空',
  'media.file.noSigning': '存储不接受浏览器上传。请为文件使用 S3 磁盘。',
  'media.file.failed': '无法发送文件',
  'media.file.sending': '正在发送',
  'media.file.remove': '移除',
  'media.file.removeNamed': '移除{name}的文件',
  'media.nav': '媒体库',
  'media.any': '全部',
  'media.search': '按文件名搜索',
  'media.loadError': '无法加载文件',
  'media.column.name': '文件',
  'media.column.kind': '类型',
  'media.column.size': '大小',
  'media.column.status': '状态',
  'media.column.visibility': '访问权限',
  'media.column.added': '添加时间',
  'media.kind.image': '图片',
  'media.kind.video': '视频',
  'media.kind.audio': '音频',
  'media.kind.document': '文档',
  'media.kind.other': '其他',
  'media.status.pending': '等待上传',
  'media.status.ready': '可用',
  'media.status.rejected': '已拒绝',
  'media.visibility.private': '私有',
  'media.visibility.public': '公开',
  'media.upload': '上传文件',
  'media.upload.visibility': '新文件的访问权限',
  'media.upload.limit': '单个文件最大 {size}。',
  'media.upload.used': '已用 {used}。',
  'media.upload.types': '允许类型：{types}。',
  'media.upload.empty': '文件为空',
  'media.upload.type': '不允许此类文件',
  'media.upload.size': '超过 {size}',
  'media.upload.failed': '以下文件未上传',
  'media.folder.where': '文件夹',
  'media.folder.all': '全部文件',
  'media.folder.open': '打开文件夹 {name}',
  'media.folder.new': '新建文件夹',
  'media.folder.rename': '重命名文件夹',
  'media.folder.delete': '删除文件夹',
  'media.folder.deleted': '文件夹已删除',
  'media.folder.name': '文件夹名称',
  'media.file.title': '文件',
  'media.missing': '该文件不存在',
  'media.download': '下载',
  'media.move': '移动',
  'media.move.to': '移动到：{name}',
  'media.move.up': '上一级',
  'media.move.here': '移到这里',
  'media.moved': '文件已移动',
  'media.delete': '删除',
  'media.deleted': '文件已删除',
  'media.alt': '替代文本',
  'media.altHelp': '为看不到图片的人描述图片内容。',
  'media.description': '描述',
  'media.save': '保存',
  'media.saved': '已保存',
  'media.upload.held': '已用 {used}，共 {quota}。',
  'media.upload.quota': '超出配额',
  'media.pageHelp': '应用中的文件和图片。',
  'media.files': '文件',
  'media.none': '这里还没有文件',
  'media.noneText': '将文件拖到此处，或在上方选择。',
  'media.noMatch': '没有匹配的文件',
  'media.noMatchText': '请更改或清除筛选条件。',
  'media.retry': '重试',
  'media.view': '文件显示方式',
  'media.view.grid': '网格',
  'media.view.list': '列表',
  'media.choose': '选择 {name}',
  'media.upload.drop': '将文件拖到资料库任意位置，或选择文件',
  'media.upload.as.private': '新文件：私密',
  'media.upload.as.public': '新文件：公开',
  'media.upload.clear': '清除上传列表',
  'media.upload.progress': '上传列表',
  'media.upload.progressOf': '{name} 的进度',
  'media.visibility.private.help': '私密：仅限可查看资料库的人员',
  'media.visibility.public.help': '公开：任何知道网址的人',
  'media.technical.id': '文件 ID',
  'media.technical.type': '内容类型',
  'media.bulk.noAnswer': '服务器无响应',
  'media.bulk.deleteTitle': '删除 {count} 个文件？',
  'media.bulk.deleteText': '引用已删除文件的地方将不再显示它。',
  'media.deleteAsk': '删除“{name}”？',
  'media.folder.deleteAsk': '删除文件夹“{name}”？',
  'media.folder.deleteText': '只能删除空文件夹。',
  'media.home.title': '已用空间',
  'media.home.used': '已用',
  'media.home.quota': '配额',
  'media.home.share': '配额使用比例',
  'media.home.open': '打开媒体库',
  'media.codes.module.media': '媒体库',
  'media.codes.permission.media.read': '查看和下载文件',
  'media.codes.permission.media.upload': '上传文件',
  'media.codes.permission.media.manage': '整理和删除文件',
  'media.codes.audit.media.file.created': '添加了文件',
  'media.codes.audit.media.file.confirmed': '完成了文件上传',
  'media.codes.audit.media.file.rejected': '上传的文件被拒绝',
  'media.codes.audit.media.file.downloaded': '下载了文件',
  'media.codes.audit.media.file.updated': '修改了文件信息',
  'media.codes.audit.media.file.deleted': '删除了文件',
  'media.codes.audit.media.file.expired': '清除了未完成的上传',
  'media.codes.audit.media.file.resized': '生成了图片的缩略尺寸',
  'media.codes.audit.media.folder.created': '添加了文件夹',
  'media.codes.audit.media.folder.renamed': '重命名了文件夹',
  'media.codes.audit.media.folder.moved': '移动了文件夹',
  'media.codes.audit.media.folder.deleted': '删除了文件夹',
  'media.codes.entity.media.Media': '文件',
  'media.codes.entity.media.Folder': '文件夹',
};
