/**
 * BieberKit
 *
 * @file        plugins/notifications/src/admin/components/SendButton.tsx
 * @description The button that opens the window that sends a notification, at the top of the list of what was sent and, for a person who may send and not read that list, of the inbox (UI-30, UI-35).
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

import { useText } from '@bieberkit/admin-antd';
import type { ListActionProps } from '@bieberkit/admin-antd';
import { Button } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { SendModal } from './SendModal.tsx';

export default function SendButton(props: Partial<Pick<ListActionProps, 'changed'>>): JSX.Element {
  const t = useText();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="primary" onClick={() => setOpen(true)}>
        {t('notifications.send.nav')}
      </Button>
      {open ? (
        <SendModal onClose={() => setOpen(false)} {...(props.changed === undefined ? {} : { onSent: props.changed })} />
      ) : null}
    </>
  );
}
