/**
 * BieberKit
 *
 * @file        plugins/users/src/admin/lib/roles.ts
 * @description What giving a role to many people did, from the answer that the API gives for each (UI-27, ROL-05).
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

import type { BulkOutcomes } from '@bieberkit/admin-antd';

/** The answer of the API for one person. */
export interface Assignment {
  readonly userId: string;
  readonly result: string;
  readonly code?: string;
}

export interface Why {
  readonly escalation: string;
  readonly missing: string;
  readonly other: string;
}

const sentenceOf = (answer: Assignment | undefined, why: Why): string => {
  if (answer?.code === 'ROLES_ESCALATION') return why.escalation;
  return answer?.result === 'not_found' ? why.missing : why.other;
};

export function assignmentOutcome(
  people: readonly { readonly id: string; readonly name: string }[],
  answers: readonly Assignment[],
  why: Why,
): BulkOutcomes {
  const byId = new Map(answers.map((answer) => [answer.userId, answer]));
  const failed: { name: string; message: string }[] = [];
  for (const person of people) {
    const answer = byId.get(person.id);
    // `unchanged` is a person who has the role already.
    if (answer?.result !== 'assigned' && answer?.result !== 'unchanged')
      failed.push({ name: person.name, message: sentenceOf(answer, why) });
  }
  return { done: people.length - failed.length, failed };
}
