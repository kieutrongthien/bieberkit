/**
 * BieberKit
 *
 * @file        registry/server/src/modules/approvals/module.ts
 * @description The approvals module: requests for a decision that a person asks and another approves or rejects.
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

import { defineModule } from '@bieberkit/core';
import type { ModuleDef } from '@bieberkit/core';
import { ApprovalRequest } from './entities/approval-request.ts';

// Entities go in entities/, business logic in services/, custom routes in routes/, jobs in jobs/ and subscriptions in events/.
const definition: ModuleDef = defineModule({
  name: 'approvals',
  entities: [ApprovalRequest],
});

export default definition;
