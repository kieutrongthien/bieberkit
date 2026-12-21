/**
 * blank
 *
 * @file        bieberkit.config.ts
 * @description The configuration of the project: its plugins, its database and its languages.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { defineConfig } from '@bieberkit/core';
import type { ProjectConfigInput } from '@bieberkit/core';

// The type is written: the project has isolatedDeclarations, which does not infer the type of an export.
const config: ProjectConfigInput = defineConfig({
  name: 'blank',
  author: 'Example Author <example@example.com>',
  license: 'UNLICENSED',
  database: { dialect: 'sqlite' },
  tenancy: { mode: 'single' },
  locales: { default: 'en', supported: ['en'] },
  plugins: [
    '@bieberkit/plugin-audit-log',
    '@bieberkit/plugin-media',
    '@bieberkit/plugin-notifications',
    '@bieberkit/plugin-roles',
    '@bieberkit/plugin-settings',
    '@bieberkit/plugin-users',
  ],
});

export default config;
