/**
 * blank
 *
 * @file        apps/admin/src/admin.d.ts
 * @description The type of the module that bieberkit/admin-vite makes: the admin parts of the plugins of the config.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

declare module 'virtual:bieberkit/admin' {
  import type { AdminPart } from '@bieberkit/admin-antd';

  export const parts: readonly AdminPart[];
}

declare module 'virtual:bieberkit/content-blocks' {
  import type { StartOptions } from '@bieberkit/admin-antd';

  export const blocks: NonNullable<StartOptions['contentBlocks']>;
}
