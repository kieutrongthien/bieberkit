/**
 * BieberKit
 *
 * @file        registry/admin/src/blocks/dashboard-counts/tiles.ts
 * @description The tiles of the dashboard block: which kinds of record it counts, and by which field. Edit this list.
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

/** One tile: a count of the records of an entity, with a count for each value of a field when `groupBy` is set. */
export interface Tile {
  /** The name of the entity, such as `approvals.ApprovalRequest`. A tile of an entity that the person cannot read is not drawn. */
  readonly entity: string;
  /** A field that the entity declares with `.aggregatable()` (API-15). Without it the tile shows the total only. */
  readonly groupBy?: string;
}

export const tiles: readonly Tile[] = [{ entity: 'approvals.ApprovalRequest', groupBy: 'status' }];
