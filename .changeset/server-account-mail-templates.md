---
'@bieberkit/server': minor
---

<!--
  BieberKit

  @file        .changeset/server-account-mail-templates.md
  @description Records the account mails of the server as templates.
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

The five account mails (reset, verification, invitation, new device, second factor removed) are templates in `en`, `vi` and `zh` with an HTML part and a text part (M-02, ADR 0060), sent in the default locale of the project (`locales.default`), or `en` when a language has no text, which is logged. The sender and the English words are the same as before; the mail now also has HTML. `authMessages` takes `{ locale, onFallback }`. `react`, `react-dom` and `@react-email/render` are dependencies of the server.
