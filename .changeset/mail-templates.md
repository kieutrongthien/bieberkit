---
'@bieberkit/mail': minor
---

<!--
  BieberKit

  @file        .changeset/mail-templates.md
  @description Records the mail templates of the mail package.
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

`@bieberkit/mail/react-email` makes mail templates (M-02, ADR 0060): `defineMailTemplate` and `createMailTemplates` render a component with its texts in `en`, `vi` and `zh` to a subject, HTML and a text part, fall back to `en` and report it, and keep the subject to one line. Block HTML from the serializer of `@bieberkit/content` goes in through `BlockHtml`. React, `react-dom` and `@react-email/render` are optional peer dependencies: a project that does not use the subpath installs none of them.
