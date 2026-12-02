/**
 * BieberKit
 *
 * @file        plugins/pages/src/routes/shared.ts
 * @description Applies the public site administration scope to editorial routes.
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

import { DEFAULT_TENANT } from '@bieberkit/data/orm';
import { HttpError } from '@bieberkit/http';
import type { RouteContext } from '@bieberkit/http';

export function siteScope(ctx: RouteContext): void {
  if (ctx.tenantId !== undefined && ctx.tenantId !== DEFAULT_TENANT) {
    throw new HttpError(
      'PUBLICATION_SCOPE',
      403,
      'Publications belong to the whole public site.',
      'Manage publications outside a tenant.',
    );
  }
  ctx.header('cache-control', 'private, no-store');
}
