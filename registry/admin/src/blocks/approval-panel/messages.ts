/**
 * BieberKit
 *
 * @file        registry/admin/src/blocks/approval-panel/messages.ts
 * @description The texts of the approval panel in English, Vietnamese and Chinese. Keys begin with app., the name of the admin part of a project (UI-05).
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
  'app.approvalPanel.title': 'Decision',
  'app.approvalPanel.state': 'State',
  'app.approvalPanel.nothing': 'There is nothing for you to decide here.',
  'app.approvalPanel.done': 'Saved.',
  'app.approvalPanel.confirm': 'Confirm',
  'app.approvalPanel.cancel': 'Cancel',
  'app.approvalPanel.state.pending': 'Waiting for a decision',
  'app.approvalPanel.state.approved': 'Approved',
  'app.approvalPanel.state.rejected': 'Rejected',
  'app.approvalPanel.state.withdrawn': 'Withdrawn',
  'app.approvalPanel.move.approve': 'Approve',
  'app.approvalPanel.move.reject': 'Reject',
  'app.approvalPanel.move.withdraw': 'Withdraw',
  'app.approvalPanel.move.reject.reason': 'Why is it rejected?',
};

export const vi: Texts = {
  'app.approvalPanel.title': 'Quyết định',
  'app.approvalPanel.state': 'Trạng thái',
  'app.approvalPanel.nothing': 'Ở đây bạn không có gì cần quyết định.',
  'app.approvalPanel.done': 'Đã lưu.',
  'app.approvalPanel.confirm': 'Xác nhận',
  'app.approvalPanel.cancel': 'Hủy',
  'app.approvalPanel.state.pending': 'Đang chờ quyết định',
  'app.approvalPanel.state.approved': 'Đã duyệt',
  'app.approvalPanel.state.rejected': 'Đã từ chối',
  'app.approvalPanel.state.withdrawn': 'Đã rút lại',
  'app.approvalPanel.move.approve': 'Duyệt',
  'app.approvalPanel.move.reject': 'Từ chối',
  'app.approvalPanel.move.withdraw': 'Rút lại',
  'app.approvalPanel.move.reject.reason': 'Vì sao từ chối?',
};

export const zh: Texts = {
  'app.approvalPanel.title': '决定',
  'app.approvalPanel.state': '状态',
  'app.approvalPanel.nothing': '这里没有需要您决定的事项。',
  'app.approvalPanel.done': '已保存。',
  'app.approvalPanel.confirm': '确认',
  'app.approvalPanel.cancel': '取消',
  'app.approvalPanel.state.pending': '等待决定',
  'app.approvalPanel.state.approved': '已批准',
  'app.approvalPanel.state.rejected': '已拒绝',
  'app.approvalPanel.state.withdrawn': '已撤回',
  'app.approvalPanel.move.approve': '批准',
  'app.approvalPanel.move.reject': '拒绝',
  'app.approvalPanel.move.withdraw': '撤回',
  'app.approvalPanel.move.reject.reason': '为什么拒绝？',
};
