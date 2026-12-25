/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/Refusal.tsx
 * @description A refusal of the server on a screen: its text, and what to do about it (UI-25).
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

import { AdminApiError, errorText } from '@bieberkit/admin-core';
import { Alert } from 'antd';
import type { JSX } from 'react';
import { useT } from '../lib/language.tsx';

export interface RefusalText {
  readonly text: string;
  readonly fix?: string;
}

/** What a failed call says: the text of the server with its fix, or `noAnswer` for a failure that is no answer of the server. */
export function refusalOf(error: unknown, noAnswer: string): RefusalText {
  if (!(error instanceof AdminApiError)) return { text: noAnswer };
  return error.fix === '' ? { text: error.message } : { text: error.message, fix: error.fix };
}

export function Refusal(props: {
  /** What a call threw. */
  readonly error: unknown;
  /** What could not be done, when the screen says it above the text of the server. */
  readonly title?: string;
}): JSX.Element {
  const t = useT();
  const { fix } = refusalOf(props.error, '');
  const text = errorText(t, props.error);
  const detail =
    fix === undefined
      ? props.title === undefined
        ? undefined
        : text
      : `${props.title === undefined ? '' : `${text} `}${fix}`;
  return (
    <Alert
      type="error"
      showIcon
      role="alert"
      style={{ marginBottom: 16 }}
      title={props.title ?? text}
      {...(detail === undefined ? {} : { description: detail })}
    />
  );
}
