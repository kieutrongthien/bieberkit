<!--
  BieberKit

  @file        docs/adr/0056-plugin-content-blocks.md
  @description Proposes registering plugin content blocks for validation and rendering.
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

# 0056. Register a plugin's content blocks in each application

- Status: Accepted
- Date: 2026-12-01
- Requirements: CNT-01, CNT-02, CNT-03, CNT-05, P1, PKG-01

## Context

`createContent({ blocks })` already validates custom blocks and uses their checked tree for React and HTML. A generated application's API, admin and site need the same definitions from its enabled plugins. The browser must import portable definitions without importing the plugin's backend.

## Decision

Extend `ModuleContributions` from `@bieberkit/content/plugin` with `blocks?: readonly BlockDef[]`. A plugin declares the array in `definePlugin` and exports the same array as `blocks` from `./content`. Use a package export with a default condition, as with the backend entry. The definitions live in a portable module that contains the schemas and tree renderers. Core keeps its existing contribution mechanism and dependency direction.

Collect the definitions from the resolved plugin graph when the server boots. Reject a duplicate type, a type outside its owning plugin's namespace, and a portable export whose block types differ from the backend declaration. Reuse the content registry for API validation and HTML rendering. The generator imports the portable exports from enabled plugins into the registry used by admin preview and SSR. Projects with no contributing plugin continue to use the built-in content registry.

Keep the existing JSON document and content field contract. Built-in publication writes and previews must use the registry of the running app. Existing explicitly configured fields can continue passing a `Content` instance to `contentFieldOptions`. Stored data survives disabling a plugin. Rendering uses the existing behavior for unavailable block types.

## Verification

Use a sample plugin to build a generated project, save a publication with one custom block, and compare the admin preview with the published SSR and framework-free HTML output. Check refusal of malformed payloads, duplicate types, mismatched portable exports and names outside the plugin's namespace. Build client assets without the sample plugin's backend modules.

Before the change, the publication API saved a control draft with HTTP 200 and returned `PUBLICATION_INVALID` for a draft containing a valid `review.note` block. After the change, both valid drafts saved, and the API still rejected a malformed `review.note` payload. Chromium showed the block in the editor and admin preview. The signed draft preview and the public Nitro page contained the escaped markup returned by the framework-free serializer. The built admin and site client assets excluded the sample plugin's backend.

## Dependencies

The server and test app depend on the workspace's `@bieberkit/content` registry, maintained by BieberKit under Apache-2.0. The portable content entry stays independent of the server package.
