/**
 * BieberKit
 *
 * @file        registry/server/src/modules/approvals/entities/approval-request.ts
 * @description The approvals.ApprovalRequest entity: a request that a person asks and another decides, with its states and who may move it (MOD-06, MOD-07).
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

import * as z from 'zod/mini';
import { defineEntity, f } from '@bieberkit/data';
import type { EntityDef } from '@bieberkit/data';

/**
 * A request for a decision: someone asks, someone with the right to decide approves or rejects, and the person who asked may
 * withdraw it while it waits. The state moves only through the three transitions, each with its own permission, its audit entry
 * and its event (`approvals.request.approved`, MOD-06, MOD-07). `subject` says what the request is about, in words or as a
 * reference such as `crm.Deal 8c1f`, so that this module needs no knowledge of the entity that it is used with.
 */
export const ApprovalRequest: EntityDef<'approvals.ApprovalRequest'> = defineEntity({
  name: 'approvals.ApprovalRequest',
  table: 'approvals_requests',
  tenant: true,
  fields: {
    id: f.id(),
    title: f.string({ min: 1, max: 200 }).index(),
    subject: f.string({ max: 200 }).optional(),
    details: f.text({ max: 4000 }).optional(),
    status: f
      .state({
        initial: 'pending',
        transitions: {
          approve: { from: ['pending'], to: 'approved', permission: 'approvals.request.decide' },
          reject: {
            from: ['pending'],
            to: 'rejected',
            permission: 'approvals.request.decide',
            input: z.object({ reason: z.string().check(z.minLength(3), z.maxLength(500)) }),
          },
          withdraw: { from: ['pending'], to: 'withdrawn', permission: 'approvals.request.create' },
        },
      })
      .aggregatable(),
    createdAt: f.createdAt(),
    updatedAt: f.updatedAt(),
  },
  permissions: {
    read: 'approvals.request.read',
    create: 'approvals.request.create',
    update: 'approvals.request.create',
  },
  admin: { title: 'title' },
  label: { en: 'Approval request', vi: 'Yêu cầu phê duyệt', zh: '审批请求' },
  api: { list: true, get: true, create: true, update: true },
});
