/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/messages/zh.ts
 * @description The Chinese texts of the notification screens (UI-05).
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
  'notifications.nav': '收件箱',
  'notifications.bell': '收件箱，{count} 条未读',
  'notifications.tab.inbox': '通知',
  'notifications.tab.preferences': '接收偏好',
  'notifications.show': '显示哪些通知',
  'notifications.show.all': '全部',
  'notifications.show.unread': '未读',
  'notifications.readAll': '全部标为已读',
  'notifications.read': '标为已读',
  'notifications.read.named': '标为已读：{name}',
  'notifications.delete': '删除',
  'notifications.delete.named': '删除：{name}',
  'notifications.open': '打开链接',
  'notifications.unread': '新',
  'notifications.loadError': '无法加载收件箱',
  'notifications.none': '暂无通知。',
  'notifications.noneUnread': '已全部读完。',
  'notifications.column.level': '级别',
  'notifications.column.category': '类别',
  'notifications.level.info': '信息',
  'notifications.level.success': '成功',
  'notifications.level.warning': '警告',
  'notifications.level.error': '错误',
  'notifications.channel.in-app': '后台内',
  'notifications.channel.mail': '邮件',
  'notifications.choice.named': '{category}，{channel}',
  'notifications.preferences.help': '选择每类通知的接收方式。新类别在你关闭之前默认开启。',
  'notifications.saved': '已保存',
  'notifications.send.nav': '发送通知',
  'notifications.send.people': '收件人',
  'notifications.send.search': '输入姓名或邮箱',
  'notifications.send.ids': '输入用户 ID',
  'notifications.send.title': '标题',
  'notifications.send.body': '内容',
  'notifications.send.categoryHelp': '小写字母、数字和连字符。留空表示 general。',
  'notifications.send.link': '链接',
  'notifications.send.mail': '同时发送邮件',
  'notifications.send.go': '发送',
  'notifications.send.done': '已发送，共 {count} 条通知。',
  'notifications.send.queued': '已排队，将由后台任务写入通知。',
  'notifications.description': '应用和他人发给你的消息。',
  'notifications.noneText': '发给你的消息会显示在这里和铃铛中。',
  'notifications.noneUnreadText': '新通知会显示在这里。',
  'notifications.retry': '重试',
  'notifications.delete.ask': '删除“{name}”？',
  'notifications.bell.all': '打开收件箱',
  'notifications.bell.reading': '读取中',
  'notifications.send.description': '通过管理后台和邮件通知人员。',
  'notifications.send.section.to': '接收人',
  'notifications.send.section.to.help': '将收到通知的人员。',
  'notifications.send.section.message': '内容',
  'notifications.send.section.how': '发送方式',
  'notifications.send.section.how.help': '通知始终显示在管理后台。每个人都可以关闭某一类通知。',
  'notifications.send.more': '更多',
  'notifications.send.preview': '接收人看到的内容',
  'notifications.send.previewTitle': '标题',
  'notifications.send.linkUnsafe': '此链接不会显示：必须以 https://、http:// 或 / 开头。',
  'notifications.codes.value.general': '常规',
  'notifications.codes.module.notifications': '通知',
  'notifications.codes.permission.notifications.read': '查看所有已发送的通知',
  'notifications.codes.permission.notifications.manage': '管理已发送的通知',
  'notifications.codes.permission.notifications.send': '发送通知',
  'notifications.codes.permission.notifications.read-own': '查看自己的通知',
  'notifications.codes.permission.notifications.update-own': '将自己的通知标为已读',
  'notifications.codes.permission.notifications.delete-own': '删除自己的通知',
  'notifications.codes.audit.notifications.notification.sent': '发送了通知',
  'notifications.codes.audit.notifications.notification.read': '阅读了通知',
  'notifications.codes.audit.notifications.notification.read-all': '将所有通知标为已读',
  'notifications.codes.audit.notifications.notification.deleted': '删除了通知',
  'notifications.codes.audit.notifications.notification.pruned': '清除了旧通知',
  'notifications.codes.audit.notifications.preferences.updated': '更改了接收通知的方式',
  'notifications.codes.entity.notifications.Notification': '通知',
  'notifications.codes.field.notifications.Notification.userId': '收件人',
  'notifications.codes.field.notifications.Notification.title': '标题',
  'notifications.codes.field.notifications.Notification.body': '内容',
  'notifications.codes.field.notifications.Notification.level': '级别',
  'notifications.codes.field.notifications.Notification.category': '类别',
  'notifications.codes.field.notifications.Notification.link': '链接',
  'notifications.codes.field.notifications.Notification.data': '附加数据',
  'notifications.codes.field.notifications.Notification.dedupeKey': '去重键',
  'notifications.codes.field.notifications.Notification.readAt': '阅读时间',
  'notifications.codes.field.notifications.Notification.expiresAt': '过期时间',
  'notifications.codes.field.notifications.Notification.createdAt': '发送时间',
  'notifications.codes.field.notifications.Notification.updatedAt': '更改时间',
  'notifications.codes.value.info': '信息',
  'notifications.codes.value.success': '成功',
  'notifications.codes.value.warning': '警告',
  'notifications.codes.value.error': '错误',
};
