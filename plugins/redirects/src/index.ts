/**
 * BieberKit
 *
 * @file        plugins/redirects/src/index.ts
 * @description Declares the redirects plugin and its public lookup.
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
import { Redirect } from './entities/redirect.ts';
import { routes } from './routes/index.ts';
import { publicationRedirects } from './services/redirects.ts';
import type { PublicationRedirects } from './services/redirects.ts';

export type { PublicationRedirects } from './services/redirects.ts';

declare module '@bieberkit/core' {
  interface ServiceRegistry {
    publicationRedirects: PublicationRedirects;
  }
}

const plugin: PluginDef = definePlugin({
  name: '@bieberkit/plugin-redirects',
  version: pkg.version,
  core: '*',
  dialects: ['postgres', 'mysql', 'sqlite'],
  permissions: ['redirects.read', 'redirects.manage'],
  entities: [Redirect],
  routes,
  services: {
    publicationRedirects: { scope: 'singleton', create: () => publicationRedirects },
  },
});

export default plugin;
