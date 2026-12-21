/**
 * cms
 *
 * @file        apps/server/src/modules/forms/module.ts
 * @description Declares the public forms and their stored submissions.
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { defineModule } from '@bieberkit/core';
import type { ModuleDef } from '@bieberkit/core';
import { Submission } from './entities/submission.ts';
import { routes } from './routes/index.ts';

const forms: ModuleDef = defineModule({ name: 'forms', entities: [Submission], routes });
export default forms;
