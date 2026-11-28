/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/lib/useUploads.ts
 * @description The files that are being sent to the library, one after the other, each with its progress or why it failed (UI-31).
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

import { useAdminClient, useLanguage, useText } from '@bieberkit/admin-antd';
import { AdminApiError } from '@bieberkit/admin-core';
import { useCallback, useRef, useState } from 'react';
import { mediaApi } from './api.ts';
import type { UploadOptions } from './api.ts';
import { uploadProblem } from './library.ts';
import type { Usage } from './library.ts';
import { sizeText } from './rules.ts';
import { sendingWith } from './sender.ts';

export interface Upload {
  readonly key: number;
  readonly name: string;
  readonly state: 'waiting' | 'sending' | 'done' | 'failed';
  readonly percent: number;
  /** Why it failed, in words. */
  readonly why?: string;
}

export interface Uploads {
  readonly files: readonly Upload[];
  readonly busy: boolean;
  readonly add: (files: readonly File[], where: UploadOptions, limits: Usage | undefined) => void;
  /** Takes away the files that are done or that failed. */
  readonly clear: () => void;
}

export function useUploads(sent: () => void): Uploads {
  const t = useText();
  const { locale } = useLanguage();
  const client = useAdminClient();
  const [files, setFiles] = useState<readonly Upload[]>([]);
  const [waiting, setWaiting] = useState(0);
  const next = useRef(0);
  // One after the other, also across two drops, so that the limits of the server count them as a person's.
  const queue = useRef<Promise<void>>(Promise.resolve());

  const change = useCallback((key: number, changes: Partial<Upload>): void => {
    setFiles((held) => held.map((file) => (file.key === key ? { ...file, ...changes } : file)));
  }, []);

  const add = useCallback(
    (picked: readonly File[], where: UploadOptions, limits: Usage | undefined): void => {
      // What an earlier choice of files ended with has been seen: only what is still going stays in the list.
      setFiles((held) => held.filter((file) => file.state === 'waiting' || file.state === 'sending'));
      for (const file of picked) {
        const key = (next.current += 1);
        const refused = limits === undefined ? undefined : uploadProblem(limits, file);
        const why =
          refused === undefined
            ? undefined
            : t(`media.upload.${refused}`, { size: sizeText(limits?.maxBytes ?? 0, locale) });
        setFiles((held) => [
          ...held,
          {
            key,
            name: file.name,
            percent: 0,
            ...(why === undefined ? { state: 'waiting' } : { state: 'failed', why }),
          },
        ]);
        if (why !== undefined) continue;
        setWaiting((count) => count + 1);
        queue.current = queue.current.then(async () => {
          change(key, { state: 'sending' });
          try {
            await mediaApi(
              client,
              sendingWith((percent) => change(key, { percent })),
            ).uploadFile(file, where);
            change(key, { state: 'done', percent: 100 });
          } catch (error) {
            const unsigned = error instanceof AdminApiError && error.code === 'STORAGE_SIGNING_UNSUPPORTED';
            const message = error instanceof AdminApiError ? error.message : t('media.file.failed');
            change(key, { state: 'failed', why: unsigned ? t('media.file.noSigning') : message });
          }
          setWaiting((count) => count - 1);
          sent();
          return undefined;
        });
      }
    },
    [client, t, change, sent],
  );
  const clear = useCallback(
    (): void => setFiles((held) => held.filter((file) => file.state === 'waiting' || file.state === 'sending')),
    [],
  );
  return { files, busy: waiting > 0, add, clear };
}
