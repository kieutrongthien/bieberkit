/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/UploadPanel.tsx
 * @description Where files are given to the library: dropped or chosen, with their access, their limits in words and the progress of each (UI-31, MED-07).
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

import { FileDrop, useLanguage, useText } from '@bieberkit/admin-antd';
import { Alert, Button, Progress, Select } from 'antd';
import type { JSX } from 'react';
import { typeNames, VISIBILITIES } from '../lib/library.ts';
import type { Usage } from '../lib/library.ts';
import { sizeText } from '../lib/rules.ts';
import type { Uploads } from '../lib/useUploads.ts';
import styles from './media.module.css';

export type Visibility = 'private' | 'public';

export function UploadPanel(props: {
  readonly limits: Usage | undefined;
  readonly uploads: Uploads;
  readonly visibility: Visibility;
  readonly onVisibility: (value: Visibility) => void;
  readonly onFiles: (files: readonly File[]) => void;
}): JSX.Element {
  const t = useText();
  const { locale } = useLanguage();
  const { limits, uploads } = props;
  const words =
    limits === undefined
      ? undefined
      : [
          t('media.upload.limit', { size: sizeText(limits.maxBytes, locale) }),
          limits.quotaBytes === null
            ? t('media.upload.used', { used: sizeText(limits.usedBytes, locale) })
            : t('media.upload.held', {
                used: sizeText(limits.usedBytes, locale),
                quota: sizeText(limits.quotaBytes, locale),
              }),
          t('media.upload.types', { types: typeNames(limits.allowedTypes) }),
        ].join(' ');
  const failed = uploads.files.filter((file) => file.state === 'failed');
  const going = uploads.files.filter((file) => file.state !== 'failed');
  return (
    <div>
      <FileDrop
        label={t('media.upload.drop')}
        choose={t('media.upload')}
        multiple
        {...(limits === undefined ? {} : { accept: limits.allowedTypes.join(',') })}
        {...(words === undefined ? {} : { hint: words })}
        onFiles={props.onFiles}
      />
      <div className={styles.toolbar}>
        <Select<Visibility>
          aria-label={t('media.upload.visibility')}
          value={props.visibility}
          onChange={props.onVisibility}
          style={{ minWidth: 220, marginTop: 8 }}
          options={VISIBILITIES.map((value) => ({
            value: value === 'public' ? 'public' : 'private',
            label: t(`media.upload.as.${value}`),
          }))}
        />
        {uploads.files.length > 0 && !uploads.busy ? (
          <Button type="link" onClick={uploads.clear}>
            {t('media.upload.clear')}
          </Button>
        ) : null}
      </div>
      {going.length === 0 ? null : (
        <ul className={styles.queue} aria-label={t('media.upload.progress')}>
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
      {failed.length === 0 ? null : (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 12 }}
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
    </div>
  );
}
