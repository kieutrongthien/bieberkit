/**
 * BieberKit
 *
 * @file        plugins/seo/src/index.ts
 * @description Declares localized search metadata and its page composition fragment.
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

import { definePlugin } from '@bieberkit/core';
import type { PluginDef } from '@bieberkit/core';
import pkg from '../package.json' with { type: 'json' };
import { Metadata } from './entities/metadata.ts';
import { routes } from './routes/index.ts';
import { meta } from './services/metadata.ts';

const plugin: PluginDef = definePlugin({
  name: '@bieberkit/plugin-seo',
  version: pkg.version,
  core: '*',
  dialects: ['postgres', 'mysql', 'sqlite'],
  requires: { '@bieberkit/plugin-pages': '*' },
  permissions: ['seo.read', 'seo.manage'],
  entities: [Metadata],
  routes,
  fragments: [meta],
});

export default plugin;
