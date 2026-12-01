<!--
  BieberKit

  @file        docs/adr/0050-content-editor-integration.md
  @description Records how the lazy Tiptap editor writes and previews BieberKit content.
  @author      Bieber Kieu <kieutrongthien@gmail.com>
  @copyright   Copyright (c) 2026 Bieber Kieu
  @license     Apache-2.0

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.

  SPDX-License-Identifier: Apache-2.0
-->

# 0050. Block editor integration

- Status: Proposed
- Date: 2026-11-30
- Deciders: Bieber Kieu
- Requirements: CNT-01 to CNT-04, UI-11, UI-12, SCH-07, P9

## Context

ADR 0004 selects Tiptap 3. ADR 0038 defines the storage format and a shared React renderer. The admin field needs to edit that document through the existing custom-field contract, and users need a preview that renders the stored blocks as the site does.

## Options

| Option                                       | Benefit                                                                                          | Cost                                                                  |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| A. Lazy shared field in the Ant Design admin | Any project entity can use the field. The site, API and admin entry do not load the editor code. | The editor must bridge the stored format and Tiptap's document model. |
| B. CMS-only editor                           | The template owns the editorial experience.                                                      | Project entities outside CMS need another editor integration.         |

## Decision

Use a shared admin content control with a lazy import. Entities declare it with the existing custom-field API. The field stores versioned JSON and shares validation with the content renderer. Tiptap supplies editable text, headings, lists, quotes and tables. Atomic blocks retain their typed payload and have controls for their block fields. The React preview uses the same content instance and render options as the public renderer.

Keep the Tiptap tree at the editor boundary. Conversion preserves readable blocks and registered custom block payloads and validates the resulting document before it reaches the form. Editor changes during IME composition are applied after the composition ends. The parser is also used for direct writes to the field.

| Runtime package           | Reason                                      | Maintainer          | License |
| ------------------------- | ------------------------------------------- | ------------------- | ------- |
| `@tiptap/core`            | Editor node definitions and document schema | Tiptap contributors | MIT     |
| `@tiptap/pm`              | ProseMirror peer of the editor              | Tiptap contributors | MIT     |
| `@tiptap/react`           | React editor component                      | Tiptap contributors | MIT     |
| `@tiptap/starter-kit`     | Standard text, marks and list extensions    | Tiptap contributors | MIT     |
| `@tiptap/extension-table` | Tables and their row and cell extensions    | Tiptap contributors | MIT     |

## Evidence

ADR 0004 records the dependency spike and the Vietnamese input cases. Tiptap documents its React integration, node API and table kit. [React](https://tiptap.dev/docs/editor/getting-started/install/react) · [Node API](https://tiptap.dev/docs/editor/extensions/custom-extensions/create-new/node) · [TableKit](https://tiptap.dev/docs/editor/extensions/functionality/table-kit)

On 2026-12-01, both editors passed the Vietnamese input cases from ADR 0004 on Ubuntu 26.04.1 with IBus UniKey `0.7.0~beta1-3` and Chromium `159.0.8154.6`. Headful Chromium ran under X11 via Xvfb. X11 key events went through the operating-system input method and produced native `compositionstart`, `compositionupdate` and `compositionend` events.

| Editor         | Input | Four phrases | Mid-word tone change | Table cell | List item |
| -------------- | ----- | ------------ | -------------------- | ---------- | --------- |
| Tiptap 3.35.0  | Telex | Pass         | Pass                 | Pass       | Pass      |
| Tiptap 3.35.0  | VNI   | Pass         | Pass                 | Pass       | Pass      |
| Lexical 0.53.0 | Telex | Pass         | Pass                 | Pass       | Pass      |
| Lexical 0.53.0 | VNI   | Pass         | Pass                 | Pass       | Pass      |

Each run typed `Tiếng Việt có dấu`, `đường`, `nguyễn` and `thương mại`. The IME changed the in-progress `tiề` to `tiế` before committing `tiếng`. It also typed `đường` in a table cell and `thương mại` in a list item. The Tiptap runs used the generated admin's publication form and verified all three blocks after saving and reopening the SQLite draft. That check caught a table inserted within a list item failing to save. The toolbar inserts the table after the enclosing block, and the Chromium regression checks the persisted document.

## Consequences

The content document remains portable and editable across admin and site. The Tiptap dependencies are confined to the admin package and the browser only loads their code when an entity opens the editor.

## Spec changes

The storage, editor and shared preview are already specified by CNT-01 to CNT-04 and UI-11. The field uses SCH-07.

## Follow-ups

The Chromium editor tests verify the editor-to-document round trip. The generated site integration in ADR 0053 verifies a saved admin edit against Nitro SSR.
