/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/content-blocks.ts
 * @description Carries the project content blocks from the admin entry to lazy editors.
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

import { createContext, useContext } from 'react';
import type { Context } from 'react';
import type { BlockDef } from '@bieberkit/content';

export const AdminContentBlocks: Context<readonly BlockDef[]> = createContext<readonly BlockDef[]>([]);

/** The portable block definitions enabled in the project's admin. */
export function useContentBlocks(): readonly BlockDef[] {
  return useContext(AdminContentBlocks);
}
