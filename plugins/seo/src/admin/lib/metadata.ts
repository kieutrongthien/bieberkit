/**
 * BieberKit
 *
 * @file        plugins/seo/src/admin/lib/metadata.ts
 * @description Reads published search fields returned by the admin API.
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

export interface MetadataInput {
  readonly title: string;
  readonly description: string;
  readonly canonical: string;
  readonly image: string;
  readonly robots: '' | 'index' | 'noindex';
}

function field(value: unknown, name: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, name) : undefined;
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

export function readMetadata(input: unknown): MetadataInput {
  const data = field(input, 'data');
  const robots = field(data, 'robots');
  return {
    title: text(field(data, 'title')),
    description: text(field(data, 'description')),
    canonical: text(field(data, 'canonical')),
    image: text(field(data, 'image')),
    robots: robots === 'index' || robots === 'noindex' ? robots : '',
  };
}
