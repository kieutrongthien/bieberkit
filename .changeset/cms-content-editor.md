---
'@bieberkit/admin-antd': patch
'@bieberkit/admin-core': patch
---

<!--
  BieberKit

  @file        .changeset/cms-content-editor.md
  @description Records the CMS content editor and shared save bar improvements.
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

Improve the content editor with responsive editing and preview, format indicators, undo and redo, and predictable dialog focus. Add optional read-only and validity handling, and let forms disable Save while keeping Discard available.

Expose the configured block definitions through `useContentBlocks()` for consistent draft recovery. Let forms name their save action and opt out of its global shortcut without losing the leave guard.
