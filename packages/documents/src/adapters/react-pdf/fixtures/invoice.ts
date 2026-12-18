/**
 * BieberKit
 *
 * @file        packages/documents/src/adapters/react-pdf/fixtures/invoice.ts
 * @description A template for the tests: an invoice with a customer and lines, set in the bundled font.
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
import { Document, Page, Text, View } from '@react-pdf/renderer';

interface Line {
  readonly name: string;
  readonly quantity: number;
}

export default function invoice(data: Readonly<Record<string, unknown>>): ReturnType<typeof h> {
  const lines = Array.isArray(data['lines']) ? (data['lines'] as readonly Line[]) : [];
  return h(
    Document,
    null,
    h(
      Page,
      { size: 'A4', style: { fontFamily: 'Noto Sans', fontSize: 11, padding: 32 } },
      h(Text, null, typeof data['customer'] === 'string' ? data['customer'] : ''),
      h(View, null, ...lines.map((line, index) => h(Text, { key: index }, `${line.name} ${String(line.quantity)}`))),
    ),
  );
}
