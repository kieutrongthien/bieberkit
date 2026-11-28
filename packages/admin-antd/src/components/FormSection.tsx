/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/FormSection.tsx
 * @description A part of a form or of a page: its title and help beside its controls (UI-40).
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

import { useId } from 'react';
import type { JSX, ReactNode } from 'react';

export function FormSection(props: {
  readonly title: string;
  readonly description?: ReactNode;
  readonly children: ReactNode;
}): JSX.Element {
  const id = useId();
  return (
    <section className="bk-section" aria-labelledby={id}>
      <div className="bk-section-intro">
        <h2 id={id}>{props.title}</h2>
        {props.description === undefined ? null : <p>{props.description}</p>}
      </div>
      <div className="bk-section-body">{props.children}</div>
    </section>
  );
}
