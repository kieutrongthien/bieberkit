/**
 * BieberKit
 *
 * @file        plugins/settings/src/admin/components/ImportSettings.tsx
 * @description Importing a file of settings: what it would change is shown first, and applied only when asked (OPS-03, UI-29).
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

import { DataList, Refusal, useAction, useText } from '@bieberkit/admin-antd';
import { Alert, Button, Modal } from 'antd';
import { useState } from 'react';
import type { ChangeEvent, JSX } from 'react';
import { toImport } from '../lib/settings.ts';
import type { ImportEntry, ImportLine } from '../lib/settings.ts';
import { useSettingsApi } from '../lib/useSettings.ts';

export function ImportSettings(props: {
  readonly onClose: () => void;
  readonly applied: () => Promise<void>;
}): JSX.Element {
  const t = useText();
  const api = useSettingsApi();
  const { run, busy, failure, clear } = useAction();
  const [entries, setEntries] = useState<readonly ImportEntry[]>([]);
  const [report, setReport] = useState<readonly ImportLine[] | undefined>();
  const [unreadable, setUnreadable] = useState(false);
  const choose = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    setReport(undefined);
    clear();
    if (file === undefined) return;
    const found = toImport(await file.text());
    setUnreadable(found === undefined);
    if (found === undefined) return;
    setEntries(found);
    await run(async () => setReport(await api.importStored(found, true)));
  };
  const refused = report?.some((line) => line.result === 'invalid') === true;
  const apply = async (): Promise<void> => {
    const done = await run(async () => {
      await api.importStored(entries, false);
      await props.applied();
    }, t('settings.import.done'));
    if (done) props.onClose();
  };
  return (
    <Modal open width={640} title={t('settings.import.title')} footer={null} onCancel={props.onClose}>
      {failure === undefined ? null : <Refusal error={failure} />}
      <p>{t('settings.import.help')}</p>
      <p>
        <label>
          {`${t('settings.import.file')} `}
          <input type="file" accept="application/json,.json" onChange={(event) => void choose(event)} />
        </label>
      </p>
      {unreadable ? <Alert type="error" showIcon title={t('settings.import.unreadable')} /> : null}
      {report === undefined ? null : (
        <>
          {refused ? <Alert type="error" showIcon title={t('settings.import.refused')} /> : null}
          <DataList<ImportLine>
            label={t('settings.import.report')}
            rows={report}
            rowKey={(line) => line.key}
            empty={t('settings.import.nothing')}
            columns={[
              { key: 'key', title: t('settings.import.setting'), render: (line) => line.key },
              {
                key: 'result',
                title: t('settings.import.change'),
                render: (line) => t(`settings.import.result.${line.result}`),
              },
              { key: 'why', title: t('settings.import.why'), render: (line) => line.message ?? '' },
            ]}
          />
          <Button
            type="primary"
            loading={busy}
            disabled={refused || report.length === 0}
            style={{ marginTop: 12 }}
            onClick={() => void apply()}
          >
            {t('settings.import.apply')}
          </Button>
        </>
      )}
    </Modal>
  );
}
