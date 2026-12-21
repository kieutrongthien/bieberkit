/**
 * BieberKit
 *
 * @file        plugins/notifications/src/permissions.dialects.test.ts
 * @description The generated permission and tenant tests of the notifications plugin, on every dialect (TST-03, M2.7).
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

import { describeDialects, describeEntityPermissions } from '@bieberkit/testing';
import { NIL_TENANT } from '@bieberkit/auth';
import { uuid7 } from '@bieberkit/data';
import notifications, { scopedPermissions } from './index.ts';

describeDialects('the permissions of notifications', ({ open }) => {
  describeEntityPermissions({
    modules: [notifications.module],
    open,
    // The list of what was sent is of the whole system: it is read in the nil tenant, and a request of a tenant reaches no row (NTF-07).
    tenants: { 'notifications.Notification': [NIL_TENANT, uuid7()] },
    matrix: { 'notifications.Notification': { scoped: scopedPermissions } },
  });
});
