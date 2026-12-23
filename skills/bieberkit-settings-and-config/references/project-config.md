<!--
  BieberKit

  @file        skills/bieberkit-settings-and-config/references/project-config.md
  @description Reference of bieberkit.config.ts: every key of the project configuration.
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

# `bieberkit.config.ts`

What the project is, and nothing that is a secret or that differs between environments (CFG-08). The file is validated at build and at boot with the same error format as the environment (CFG-09). Do not read `process.env` in it.

```text
import { defineConfig } from '@bieberkit/core';
import type { ProjectConfigInput } from '@bieberkit/core';

// The type is written: the project has isolatedDeclarations, which does not infer the type of an export.
const config: ProjectConfigInput = defineConfig({
  name: 'example-project',
  author: 'Ada Lovelace <ada@example.com>',
  license: 'UNLICENSED',
  database: { dialect: 'postgres' },
  tenancy: { mode: 'single' },
  locales: { default: 'en', supported: ['en', 'vi'] },
  plugins: [
    '@bieberkit/plugin-users',
    '@bieberkit/plugin-roles',
    ['@bieberkit/plugin-seo', { sitemap: true }],
  ],
  admin: { menu: [/* ... */] },
});

export default config;
```

| Key                 | Meaning                                                                                                                                                                           |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`              | The name of the project. The client package is `<name>-client`                                                                                                                    |
| `author`, `license` | Written into every file header (`bieberkit check headers`) and the `LICENSE`                                                                                                      |
| `database.dialect`  | `postgres`, `mysql` or `sqlite`. The migrations are of this dialect                                                                                                               |
| `tenancy.mode`      | `single` (one default tenant; a request names none) or `shared-schema` (a tenant for each customer). Both have the `tenant_id` columns                                            |
| `locales`           | `default` and `supported` language tags. Entities with `.localized()` fields and the site use them                                                                                |
| `plugins`           | The plugins, in the order that matters: a name, or `[name, options]` where the plugin declares options. Plugins are dependencies in `package.json` and are listed here explicitly |
| `admin`             | Options of the admin, such as the entries of the menu                                                                                                                             |
| `site`, `theme`     | Options of the public site and its theme, when you made one                                                                                                                       |

## Rules

- Project modules are found by convention, `apps/server/src/modules/*/module.ts`: do not list them.
- To add a plugin use `bieberkit add <plugin>`: it installs, edits this list as text in its own style and adds the environment keys. To remove one, `bieberkit remove <plugin>`.
- `bieberkit plugins` prints the resolved order and the graph of what each plugin requires. A bad order or version is `PLG_*` at boot with the problem list.
- `bieberkit check` reads `author` and `license` for the file headers: change them only on purpose.
