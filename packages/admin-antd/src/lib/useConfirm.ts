/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/lib/useConfirm.ts
 * @description The question that comes before an action that cannot be taken back (UI-40).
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

import { App } from 'antd';
import { useCallback } from 'react';
import { useT } from './language.tsx';

export interface Question {
  /** What is asked, with the name of what is acted on. */
  readonly title: string;
  /** What follows from a yes. */
  readonly text?: string;
  /** The verb of the button that says yes, such as "Delete". */
  readonly confirm: string;
  readonly danger?: boolean;
}

export function useConfirm(): (question: Question) => Promise<boolean> {
  const { modal } = App.useApp();
  const t = useT();
  return useCallback(
    (question) =>
      new Promise<boolean>((resolve) => {
        modal.confirm({
          title: question.title,
          ...(question.text === undefined ? {} : { content: question.text }),
          okText: question.confirm,
          cancelText: t('common.cancel'),
          okButtonProps: { danger: question.danger === true },
          onOk: () => resolve(true),
          onCancel: () => resolve(false),
        });
      }),
    [modal, t],
  );
}
