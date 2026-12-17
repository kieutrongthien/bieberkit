<!--
  BieberKit

  @file        docs/superpowers/plans/2026-12-01-m23-plugin-blocks.md
  @description Plans plugin content block registration across API, admin and site.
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

# Register plugin content blocks

- Status: Done on 2026-12-02

- [x] Prove draft save, publish and composition preserve a declared custom block. Add project loader tests for namespaces, duplicate names and the portable export.
- [x] Collect validated block definitions during project loading. Register the per-project content service in web, seed and test applications, and use it for publication writes and previews.
- [x] Provide one Vite virtual module backed by enabled plugins' portable exports. Feed the same definitions into the lazy admin editor and the generated site renderer.
- [x] Build a generated project with the sample plugin, check API validation and rendering, run the repository gates and update the roadmap.
