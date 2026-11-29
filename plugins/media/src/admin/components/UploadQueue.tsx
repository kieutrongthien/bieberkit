/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/UploadQueue.tsx
 * @description The uploads that are going or have ended, in a box at the corner of the window: each with its progress and, when it fails, why (UI-31).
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

import { Icon, useText } from '@bieberkit/admin-antd';
import { Alert, Button, Progress } from 'antd';
import type { JSX } from 'react';
import type { Uploads } from '../lib/useUploads.ts';
import styles from './media.module.css';

export function UploadQueue(props: { readonly uploads: Uploads }): JSX.Element | null {
  const t = useText();
  const { uploads } = props;
  if (uploads.files.length === 0) return null;
  const failed = uploads.files.filter((file) => file.state === 'failed');
  const going = uploads.files.filter((file) => file.state !== 'failed');
  return (
    <section className={styles.queue} aria-label={t('media.upload.progress')}>
      <header>
        <h2>{t('media.upload.progress')}</h2>
        {uploads.busy ? null : (
          <Button
            type="text"
            size="small"
            icon={<Icon names={['close']} size={16} />}
            aria-label={t('media.upload.clear')}
            onClick={uploads.clear}
          />
        )}
      </header>
      {failed.length === 0 ? null : (
        <Alert
          type="error"
          showIcon
          title={t('media.upload.failed')}
          description={
            <ul>
              {failed.map((file) => (
                <li key={file.key}>{`${file.name}: ${file.why ?? ''}`}</li>
              ))}
            </ul>
          }
        />
      )}
      {going.length === 0 ? null : (
        <ul>
          {going.map((file) => (
            <li key={file.key}>
              <span>{file.name}</span>
              <Progress
                percent={file.percent}
                size="small"
                aria-label={t('media.upload.progressOf', { name: file.name })}
                {...(file.state === 'done' ? { status: 'success' as const } : {})}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
