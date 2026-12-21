/**
 * cms
 *
 * @file        apps/site/src/content-blocks.d.ts
 * @description Types the portable content definitions of the enabled plugins.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

declare module 'virtual:bieberkit/content-blocks' {
  import type { BlockDef } from '@bieberkit/content';

  export const blocks: readonly BlockDef[];
}
