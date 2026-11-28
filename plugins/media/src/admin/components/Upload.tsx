/**
 * BieberKit
 *
 * @file        plugins/media/src/admin/components/Upload.tsx
 * @description Sending files into the folder that is open: the limits are said first, and a file that would be refused is not sent (MED-07, UI-31).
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
import { AdminApiError } from '@bieberkit/admin-core';
import { useQuery } from '@tanstack/react-query';
import { Alert, Flex, Select, Spin, Typography } from 'antd';
import { useState } from 'react';
import type { ChangeEvent, JSX } from 'react';
import { typeNames, uploadProblem, VISIBILITIES } from '../lib/library.ts';
import type { Usage } from '../lib/library.ts';
import { sizeText } from '../lib/rules.ts';
import { useLibraryApi } from '../lib/useLibrary.ts';

type Visibility = 'private' | 'public';

export function Upload(props: { readonly folderId: string | undefined; readonly uploaded: () => void }): JSX.Element {
  const t = useText();
  const api = useLibraryApi();
  const [visibility, setVisibility] = useState<Visibility>('private');
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<readonly string[]>([]);
  const usage = useQuery({ queryKey: ['media', 'limits'], queryFn: () => api.limits() });

  const why = (error: unknown): string => {
    if (error instanceof AdminApiError && error.code === 'STORAGE_SIGNING_UNSUPPORTED')
      return t('media.file.noSigning');
    return error instanceof Error ? error.message : t('media.file.failed');
  };
  const refusal = (limits: Usage, file: File): string | undefined => {
    const wrong = uploadProblem(limits, file);
    return wrong === undefined ? undefined : t(`media.upload.${wrong}`, { size: sizeText(limits.maxBytes) });
  };
  const send = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = event.target;
    const files = [...(input.files ?? [])];
    if (files.length === 0) return;
    setBusy(true);
    setProblems([]);
    const failed: string[] = [];
    const where = props.folderId === undefined ? {} : { folderId: props.folderId };
    for (const file of files) {
      const limits = usage.data;
      const refused = limits === undefined ? undefined : refusal(limits, file);
      if (refused !== undefined) {
        failed.push(`${file.name}: ${refused}`);
        continue;
      }
      try {
        await api.uploadFile(file, { ...where, visibility });
      } catch (error) {
        failed.push(`${file.name}: ${why(error)}`);
      }
    }
    setProblems(failed);
    setBusy(false);
    // The same file may be picked again after a failure.
    input.value = '';
    props.uploaded();
    await usage.refetch();
  };

  const limits = usage.data;
  return (
    <div style={{ marginBottom: 16 }}>
      <Flex gap="small" wrap align="center">
        <label style={{ maxWidth: '100%' }}>
          {`${t('media.upload')} `}
          <input
            type="file"
            multiple
            disabled={busy}
            style={{ maxWidth: '100%' }}
            {...(limits === undefined ? {} : { accept: limits.allowedTypes.join(',') })}
            onChange={(event) => void send(event)}
          />
        </label>
        <Select<Visibility>
          aria-label={t('media.upload.visibility')}
          value={visibility}
          onChange={setVisibility}
          style={{ minWidth: 150 }}
          options={VISIBILITIES.map((value) => ({
            value: value === 'public' ? 'public' : 'private',
            label: t(`media.visibility.${value}`),
          }))}
        />
        {busy ? <Spin size="small" description={t('media.file.sending')} /> : null}
      </Flex>
      {limits === undefined ? null : (
        <Typography.Paragraph type="secondary" style={{ margin: '4px 0 0' }}>
          {t('media.upload.limit', { size: sizeText(limits.maxBytes) })}{' '}
          {limits.quotaBytes === null
            ? t('media.upload.used', { used: sizeText(limits.usedBytes) })
            : t('media.upload.held', { used: sizeText(limits.usedBytes), quota: sizeText(limits.quotaBytes) })}{' '}
          {t('media.upload.types', { types: typeNames(limits.allowedTypes) })}
        </Typography.Paragraph>
      )}
      {problems.length === 0 ? null : (
        <Alert
          type="error"
          showIcon
          title={t('media.upload.failed')}
          description={
            <ul>
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          }
        />
      )}
    </div>
  );
}
