/**
 * BieberKit
 *
 * @file        plugins/users/src/services/invitations.ts
 * @description What the job of the waiting invitations works with: the user service of the process and how many leave at each run (IO-06).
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

import { createUserService } from '@bieberkit/auth';
import type { AuthInstance, UserService } from '@bieberkit/auth';
import type { Database } from '@bieberkit/data/orm';
import type { SettingReader } from '@bieberkit/core';
import { HttpError } from '@bieberkit/http';
import { inviteTtlDays, invitesPerMinute } from '../settings/invitations.ts';

const DAY = 86_400;

export interface Run {
  readonly users: UserService;
  /** The most invitations of one run, which the scheduler makes every minute. */
  readonly perRun: number;
}

export interface Invitations {
  /** What a run of the job works with, as the settings are now (SET-05). */
  current(): Promise<Run>;
}

const bound: { current?: Invitations } = {};

export function boundInvitations(): Invitations {
  if (bound.current === undefined) {
    throw new HttpError(
      'USERS_NOT_READY',
      500,
      'The job of the invitations ran before the services of the users plugin were made.',
      'Boot the container of the process with the users plugin before the worker starts.',
    );
  }
  return bound.current;
}

export function bindInvitations(input: {
  readonly db: Database;
  readonly auth: AuthInstance;
  readonly settings: SettingReader;
}): Invitations {
  bound.current = {
    async current() {
      const [days, perRun] = await Promise.all([
        input.settings.read(inviteTtlDays),
        input.settings.read(invitesPerMinute),
      ]);
      return {
        users: createUserService({ db: input.db, auth: input.auth, inviteTtlSeconds: days * DAY }),
        perRun,
      };
    },
  };
  return bound.current;
}
