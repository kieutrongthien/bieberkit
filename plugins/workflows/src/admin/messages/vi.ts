/**
 * BieberKit
 *
 * @file        plugins/workflows/src/admin/messages/vi.ts
 * @description The Vietnamese texts of the workflows screen.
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

export const vi: Texts = {
  'workflows.title': 'Quy trình',
  'workflows.help':
    'Các thao tác nhiều bước chạy nền. Xem mỗi quy trình đang ở đâu, vì sao một quy trình lỗi, và chạy lại hoặc hủy.',
  'workflows.allStatuses': 'Mọi trạng thái',
  'workflows.empty': 'Chưa có quy trình nào chạy',
  'workflows.emptyHelp': 'Một lượt chạy xuất hiện ở đây khi một mô-đun bắt đầu một quy trình.',
  'workflows.loadMore': 'Tải thêm',
  'workflows.workflow': 'Quy trình',
  'workflows.statusColumn': 'Trạng thái',
  'workflows.status.running': 'Đang chạy',
  'workflows.status.waiting': 'Đang chờ',
  'workflows.status.compensating': 'Đang hoàn tác',
  'workflows.status.completed': 'Hoàn tất',
  'workflows.status.compensated': 'Đã hoàn tác',
  'workflows.status.failed': 'Cần xử lý',
  'workflows.status.cancelled': 'Đã hủy',
  'workflows.step': 'Bước',
  'workflows.attempt': 'Lần thử',
  'workflows.wakeAt': 'Tiếp theo',
  'workflows.error': 'Lỗi',
  'workflows.started': 'Bắt đầu',
  'workflows.history': 'Lịch sử',
  'workflows.historyEmpty': 'Chưa có gì chạy',
  'workflows.historyEmptyHelp': 'Các lần thử của mỗi bước xuất hiện ở đây khi chúng xảy ra.',
  'workflows.phase': 'Giai đoạn',
  'workflows.phase.run': 'Bước',
  'workflows.phase.compensate': 'Hoàn tác',
  'workflows.outcome': 'Kết quả',
  'workflows.outcome.ok': 'Xong',
  'workflows.outcome.error': 'Lỗi',
  'workflows.time': 'Lúc',
  'workflows.retry': 'Chạy lại',
  'workflows.cancel': 'Hủy lượt chạy',
  'workflows.retried': 'Lượt chạy được tiếp tục',
  'workflows.cancelled': 'Lượt chạy đang được hủy',
  'workflows.confirmRetry': 'Chạy lại {name}? Nó tiếp tục từ bước hoàn tác bị lỗi.',
  'workflows.confirmCancel': 'Hủy {name}? Các bước đã xong sẽ được hoàn tác theo thứ tự ngược lại.',
  'workflows.codes.module.workflows': 'Quy trình',
  'workflows.codes.permission.workflows.manage': 'Chạy lại và hủy các lượt chạy quy trình',
  'workflows.codes.permission.workflows.read': 'Xem các lượt chạy quy trình và lịch sử của chúng',
};
