/**
 * blank
 *
 * @file        apps/server/src/main.ts
 * @description The entry point of every process: it reads the role from the arguments (web, worker, scheduler, migrate or dev) and starts it.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { main } from '@bieberkit/server';

process.exitCode = await main();
