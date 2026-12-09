/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/SaveBar.tsx
 * @description The bar of a form that has changes: save them or discard them, and a warning before leaving (UI-17, UI-40).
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

import { Button } from 'antd';
import type { JSX } from 'react';
import { useT } from '../lib/language.tsx';
import { useShortcuts } from '../lib/shortcuts.ts';
import { useLeaveGuard } from '../lib/useLeaveGuard.ts';

export function SaveBar(props: {
  readonly dirty: boolean;
  readonly busy?: boolean;
  readonly disabled?: boolean;
  readonly saveLabel?: string;
  /** Disable the document save shortcut when submission needs its own explicit action. */
  readonly shortcut?: boolean;
  readonly onSave: () => void;
  readonly onDiscard: () => void;
  /** The screen asks before it is left and listens to the keys of save itself, so the bar only shows. */
  readonly bare?: boolean;
  /** The screen keeps what is typed while only the query of its address changes, so that is not asked about. */
  readonly keepsQuery?: boolean;
}): JSX.Element | null {
  const { dirty, onSave } = props;
  const bare = props.bare === true;
  const t = useT();
  const label = props.saveLabel ?? t('form.save');
  useLeaveGuard(dirty && !bare, undefined, props.keepsQuery === true);
  // The keys of save, as on every form of the admin (UI-17).
  useShortcuts((shortcut) => {
    if (shortcut !== 'save' || !dirty || bare || props.shortcut === false) return false;
    if (!props.disabled && !props.busy) onSave();
    return true;
  });
  if (!dirty) return null;
  return (
    <div className="bk-save-bar" role="group" aria-label={t('savebar.text')}>
      <span role="status">{t('savebar.text')}</span>
      <div>
        <Button onClick={props.onDiscard} disabled={props.busy === true}>
          {t('savebar.discard')}
        </Button>
        <Button
          type="primary"
          aria-label={label}
          onClick={onSave}
          loading={props.busy === true}
          disabled={props.busy === true || props.disabled === true}
        >
          {label}
        </Button>
      </div>
    </div>
  );
}
