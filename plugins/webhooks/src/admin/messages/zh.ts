/**
 * BieberKit
 *
 * @file        plugins/webhooks/src/admin/messages/zh.ts
 * @description Chinese texts of the webhooks screens.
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
  'webhooks.title': 'Webhook',
  'webhooks.help': '把此工作区的事件在发生时发送给其他系统，并附带签名，方便接收方信任。',
  'webhooks.new': '新建接收端点',
  'webhooks.edit': '编辑',
  'webhooks.remove': '删除',
  'webhooks.rotate': '更换密钥',
  'webhooks.enable': '开启',
  'webhooks.disable': '关闭',
  'webhooks.name': '名称',
  'webhooks.url': 'URL',
  'webhooks.events': '事件',
  'webhooks.enabled': '状态',
  'webhooks.on': '开启',
  'webhooks.off': '关闭',
  'webhooks.empty': '没有接收端点',
  'webhooks.emptyHelp': '添加一个接收端点，即可开始向其他系统发送事件。',
  'webhooks.saved': '接收端点已保存',
  'webhooks.removed': '接收端点已删除',
  'webhooks.leave': '有未保存的更改。要离开此页面吗？',
  'webhooks.cancel': '取消',
  'webhooks.confirmRemove': '删除接收端点 {name}？它的日志会保留。',
  'webhooks.confirmRotate': '更换 {name} 的密钥？旧密钥会立即失效。',
  'webhooks.formTitle': '事件发送到哪里',
  'webhooks.formHelp': '每个匹配的事件都会以带签名的 JSON POST 请求发送到该 URL。',
  'webhooks.urlHelp': '一个 https 地址。接收方须在几秒内返回 200 至 299 的状态码。',
  'webhooks.eventsHelp': '输入名称后按回车：* 表示所有事件，crm.deal.won 表示单个事件，crm.deal.* 表示一组事件。',
  'webhooks.secretTitle': '签名密钥',
  'webhooks.secretHelp': '请现在复制此密钥并妥善保管，它不会再次显示。接收方用它来校验签名。',
  'webhooks.secretDone': '我已复制',
  'webhooks.logTitle': '发送记录',
  'webhooks.logHelp': '每一次发送事件的尝试，最新的在前。',
  'webhooks.allEndpoints': '所有接收端点',
  'webhooks.logEmpty': '还没有发送记录',
  'webhooks.logEmptyHelp': '事件到达接收端点时，尝试会显示在这里。',
  'webhooks.loadMore': '加载更多',
  'webhooks.event': '事件',
  'webhooks.endpoint': '接收端点',
  'webhooks.attempt': '尝试次数',
  'webhooks.status': '结果',
  'webhooks.status.success': '已送达',
  'webhooks.status.failed': '失败，将重试',
  'webhooks.status.dead': '已放弃',
  'webhooks.code': 'HTTP 状态码',
  'webhooks.duration': '耗时',
  'webhooks.error': '错误',
  'webhooks.time': '时间',
  'webhooks.codes.module.webhooks': 'Webhook',
  'webhooks.codes.permission.webhooks.manage': '管理 webhook 接收端点',
  'webhooks.codes.permission.webhooks.read': '查看 webhook 接收端点和发送记录',
};
