/**
 * BieberKit
 *
 * @file        plugins/audit-log/src/admin/lib/useSentence.ts
 * @description The words of an entry of the audit log in the language of the admin: its sentence, who did it and the kind of record (UI-32, UI-39).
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

import { useCodeLabel, useText, useWrittenCodeLabel } from '@bieberkit/admin-antd';
import { useMemo } from 'react';
import type { LogEntry } from './log.ts';
import { recordNameOf, unnamedActor, verbOf } from './sentence.ts';

const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

export interface Words {
  /** Who did it: their name, "System" or "Someone". */
  who(entry: LogEntry): string;
  /** "Olivia added a person: Ann". */
  sentence(entry: LogEntry): string;
  /** The name of an action as a choice of a filter: what was done, with no one before it. */
  action(code: string): string;
  /** The name of a kind of record. */
  kind(code: string): string;
}

export function useWords(): Words {
  const t = useText();
  const label = useCodeLabel();
  const written = useWrittenCodeLabel();
  return useMemo<Words>(() => {
    const kind = (code: string): string => label('entity', code);
    const who = (entry: LogEntry): string => entry.who || t(`audit-log.${unnamedActor(entry)}`);
    /** What was done: the words that a part wrote, the verb of an entity of a project, or the name that is made. */
    const done = (entry: LogEntry): string => {
      const found = written('audit', entry.action);
      if (found !== undefined) return found;
      const verb = verbOf(entry.action, entry.entity);
      return verb === undefined
        ? t('audit-log.did.other', { action: label('audit', entry.action) })
        : t(`audit-log.did.${verb}`, { entity: kind(entry.entity) });
    };
    return {
      who,
      kind,
      sentence(entry) {
        const name = recordNameOf(entry.data, entry.action.startsWith(`${entry.entity}.`) && hasMove(entry.data));
        const said = t('audit-log.sentence', { who: who(entry), what: done(entry) });
        return name === undefined ? said : t('audit-log.sentence.named', { sentence: said, name });
      },
      action: (code) => capital(written('audit', code) ?? label('audit', code)),
    };
  }, [t, label, written]);
}

/** A move between the states of a record has `from` and `to`, and a rename of a folder has them too. */
const hasMove = (data: unknown): boolean => typeof data === 'object' && data !== null && 'from' in data && 'to' in data;
