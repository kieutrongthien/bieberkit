/**
 * BieberKit
 *
 * @file        plugins/pages/src/index.ts
 * @description Declares the pages plugin with editorial and public composition routes.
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
import { Publication } from './entities/publication.ts';
import { PublicComment } from './entities/public-comment.ts';
import { Translation } from './entities/translation.ts';
import { routes } from './routes/index.ts';
import { fragments } from './services/composition.ts';

const plugin: PluginDef = definePlugin({
  name: '@bieberkit/plugin-pages',
  version: pkg.version,
  core: '*',
  dialects: ['postgres', 'mysql', 'sqlite'],
  requires: { '@bieberkit/plugin-redirects': '*' },
  permissions: ['pages.read', 'pages.manage', 'pages.publish'],
  entities: [Publication, Translation, PublicComment],
  routes,
  fragments,
});

export default plugin;
export { seedPublication } from './services/publication.ts';
export type { PublicationSeed } from './services/publication.ts';
export { Publication } from './entities/publication.ts';
export { taxonomyRoutes } from './routes/taxonomy.ts';
export type { TaxonomyRoutes } from './routes/taxonomy.ts';
