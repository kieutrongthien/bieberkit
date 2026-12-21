/**
 * blank
 *
 * @file        apps/admin/vite.config.ts
 * @description Builds the admin of the project from the admin parts of the plugins of bieberkit.config.ts.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import react from '@vitejs/plugin-react';
import { bieberkitAdmin } from 'bieberkit/admin-vite';
import { bieberkitContent } from 'bieberkit/content-vite';
import { defineConfig } from 'vite';
import type { UserConfig } from 'vite';

const config: UserConfig = defineConfig({ plugins: [react(), bieberkitAdmin(), bieberkitContent()] });

export default config;
