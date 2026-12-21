---
'create-bieberkit': patch
---

<!--
  BieberKit

  @file        .changeset/create-next-generate.md
  @description The next steps of create say to run bieberkit generate when create did not (--no-install, or an install or generate that failed), so a new project passes bieberkit check (GEN-01).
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

A new project made with --no-install failed `bieberkit check` with `BK_GENERATED_STALE` until `bieberkit generate` ran, and the steps printed at the end did not say so. They now do, and `Scaffolded` carries `generated`.
