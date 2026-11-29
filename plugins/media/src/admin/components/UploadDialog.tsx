/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/UploadDialog.tsx
 * @description The window of an upload: who may read the new files, what may be sent, and the area that takes them (UI-31, MED-01, MED-07).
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
import { Modal, Radio, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { typeNames } from '../lib/library.ts';
import type { Usage } from '../lib/library.ts';
import { sizeText } from '../lib/rules.ts';
import styles from './media.module.css';

export type Visibility = 'private' | 'public';

export function UploadDialog(props: {
  readonly limits: Usage | undefined;
  /** The name of the folder that takes the files. */
  readonly into: string;
  readonly onClose: () => void;
  readonly onFiles: (files: readonly File[], visibility: Visibility) => void;
}): JSX.Element {
  const t = useText();
  const { locale } = useLanguage();
  const { limits } = props;
  const [visibility, setVisibility] = useState<Visibility>('private');
  const words =
    limits === undefined
      ? undefined
      : [
          t('media.upload.limit', { size: sizeText(limits.maxBytes, locale) }),
          t('media.upload.types', { types: typeNames(limits.allowedTypes) }),
        ].join(' ');
  return (
    <Modal open title={t('media.upload')} footer={null} onCancel={props.onClose}>
      <Typography.Paragraph>{t('media.upload.into', { name: props.into })}</Typography.Paragraph>
      <Radio.Group
        className={styles.access}
        aria-label={t('media.upload.visibility')}
        value={visibility}
        onChange={(event) => setVisibility(event.target.value === 'public' ? 'public' : 'private')}
        options={['private', 'public'].map((value) => ({ value, label: t(`media.visibility.${value}.help`) }))}
      />
      <FileDrop
        label={t('media.upload.drop')}
        choose={t('media.upload.choose')}
        multiple
        {...(limits === undefined ? {} : { accept: limits.allowedTypes.join(',') })}
        {...(words === undefined ? {} : { hint: words })}
        onFiles={(files) => {
          props.onFiles(files, visibility);
          props.onClose();
        }}
      />
    </Modal>
  );
}
