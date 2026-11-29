/**
 * BieberKit
 *
 * @file        packages/server/src/system.ts
 * @description What the server says about itself to an administrator: the application, whether each service answers, the plugins, the variables without a secret, and a test of the mail (CFG-05, SEC-09).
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

import type {
  EnvSchema,
  SystemApplication,
  SystemCheck,
  SystemPlugin,
  SystemService,
  SystemVariable,
} from '@bieberkit/core';
import { HttpError } from '@bieberkit/http';

/** How long a service may take to answer before it counts as down. */
const WAIT_MS = 5000;
const PROBLEM_MAX = 300;
/** A variable of a plugin that is named like a secret is held back also when the plugin did not mark it. */
const SECRET_NAME = /(?:SECRET|PASSWORD|PASSWD|TOKEN|CREDENTIAL|PRIVATE|_KEY|_DSN)(?:_|$)/;
/** The login of an address, such as `smtp://user:pass@host`. */
const LOGIN = /(\b[a-z][a-z0-9+.-]*:\/\/)[^/\s"'@]+@/gi;

export interface SystemInput {
  readonly application: SystemApplication;
  readonly plugins: readonly SystemPlugin[];
  /** The variables of the framework and of the plugins, merged. */
  readonly schema: EnvSchema<unknown>;
  /** Their values as they were read. */
  readonly values: Readonly<Record<string, unknown>>;
  readonly drivers: Readonly<Record<SystemCheck['name'], string>>;
  /** Each throws when its service does not answer. The queue has none: no call of its contract asks it. */
  readonly checks: Readonly<Record<'database' | 'cache' | 'storage' | 'mail', () => Promise<void>>>;
  /** The values that must never be said, such as those that the logger leaves out. */
  readonly secrets: readonly string[];
  /** Sends the test mail at once, and throws what the server of the mail refused. */
  readonly sendMail: (to: string) => Promise<void>;
  readonly emailOf: (userId: string) => Promise<string | undefined>;
  /** Throws when this person asked for too many test mails, so that the button is no way to send many (OPS-02). */
  readonly limit: (userId: string) => Promise<void>;
  readonly waitMs?: number;
}

/** Why something failed, without a secret, cut to a line that a screen can hold. */
function problemOf(error: unknown, secrets: readonly string[]): string {
  let text = error instanceof Error ? error.message : String(error);
  for (const secret of secrets) if (secret.length >= 4) text = text.replaceAll(secret, '***');
  return text.replace(LOGIN, '$1***@').slice(0, PROBLEM_MAX);
}

const textOf = (value: unknown): string => (Array.isArray(value) ? value.map(String).join(', ') : String(value));

function variablesOf(input: SystemInput): SystemVariable[] {
  return Object.entries(input.schema.keys).map(([key, def]) => {
    const value = input.values[key];
    const text = value === undefined || value === null ? '' : textOf(value);
    const secret = def.secret || SECRET_NAME.test(key);
    const said = { key, description: def.description, secret, set: text !== '' };
    if (secret) return said;
    return {
      ...said,
      ...(text === '' ? {} : { value: text.replace(LOGIN, '$1***@') }),
      ...(def.hasDefault ? { default: textOf(def.default).replace(LOGIN, '$1***@') } : {}),
    };
  });
}

async function checked(input: SystemInput, name: SystemCheck['name']): Promise<SystemCheck> {
  const said = { name, driver: input.drivers[name] };
  if (name === 'queue') return { ...said, status: 'unchecked' };
  const wait = input.waitMs ?? WAIT_MS;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`No answer within ${String(wait)} ms.`)), wait);
  });
  try {
    await Promise.race([input.checks[name](), late]);
    return { ...said, status: 'ok' };
  } catch (error) {
    return { ...said, status: 'down', problem: problemOf(error, input.secrets) };
  } finally {
    clearTimeout(timer);
  }
}

const NAMES: readonly SystemCheck['name'][] = ['database', 'cache', 'queue', 'storage', 'mail'];

export function createSystemService(input: SystemInput): SystemService {
  return {
    async report() {
      return {
        application: input.application,
        services: await Promise.all(NAMES.map((name) => checked(input, name))),
        plugins: input.plugins,
        variables: variablesOf(input),
      };
    },
    async testMail(userId) {
      const to = await input.emailOf(userId);
      if (to === undefined) {
        throw new HttpError(
          'SYSTEM_NO_ADDRESS',
          409,
          'The account has no address to send to.',
          'Sign in as a person with an email address.',
        );
      }
      await input.limit(userId);
      try {
        await input.sendMail(to);
        return { sent: true, to };
      } catch (error) {
        return { sent: false, to, problem: problemOf(error, input.secrets) };
      }
    },
  };
}
