/**
 * BieberKit
 *
 * @file        packages/documents/src/adapters/react-pdf/fixtures/project-font.ts
 * @description A template for the tests that is set in a font that a project registers.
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

import { createElement as h } from 'react';
import { Document, Page, Text } from '@react-pdf/renderer';

export default function projectFont(data: Readonly<Record<string, unknown>>): ReturnType<typeof h> {
  return h(
    Document,
    null,
    h(
      Page,
      { size: 'A4', style: { fontFamily: 'Project Sans' } },
      h(Text, null, typeof data['customer'] === 'string' ? data['customer'] : ''),
    ),
  );
}
