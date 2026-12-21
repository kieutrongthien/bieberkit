/**
 * blank
 *
 * @file        apps/admin/src/main.tsx
 * @description Starts the admin with the admin parts of the plugins. Screens of your own go in src/part.ts.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { startAdmin } from '@bieberkit/admin-antd';
import { parts } from 'virtual:bieberkit/admin';
import { blocks } from 'virtual:bieberkit/content-blocks';

const root = document.getElementById('root');
if (root === null) throw new Error('The page has no #root.');
startAdmin(root, { parts, contentBlocks: blocks });
