/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/PersonCell.tsx
 * @description A person in a row or at the head of a page: initials, a name and a second line (UI-40).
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

import type { JSX, ReactNode } from 'react';
import { firstLetter } from '../shell/Brand.tsx';

/** The first letters of the first and the last word of a name, which are what a person is called by in most orders of names. */
const initialsOfName = (name: string): string => {
  const words = name.split(/\s+/).filter((word) => word !== '');
  const chosen = words.length > 1 ? [words[0], words.at(-1)] : words;
  return chosen
    .map((word) => firstLetter(word ?? ''))
    .join('')
    .toUpperCase();
};

export function PersonCell(props: {
  /** The name, which also gives the initials. */
  readonly name: string;
  /** What is drawn as the name, such as a link. Without it the name is drawn. */
  readonly title?: ReactNode;
  readonly secondary?: ReactNode;
  readonly size?: 'default' | 'large';
}): JSX.Element {
  return (
    <div className={props.size === 'large' ? 'bk-person bk-person-large' : 'bk-person'}>
      <span className="bk-avatar" aria-hidden="true">
        {initialsOfName(props.name)}
      </span>
      <span className="bk-person-text">
        <span className="bk-person-name">{props.title ?? props.name}</span>
        {props.secondary === undefined ? null : <span className="bk-person-secondary">{props.secondary}</span>}
      </span>
    </div>
  );
}
