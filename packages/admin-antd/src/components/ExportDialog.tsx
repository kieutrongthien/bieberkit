/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/ExportDialog.tsx
 * @description The box of an export: which rows and which format, the wait, and the file or why there is none (IO-01, IO-05, UI-40).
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

import { MOST_CHOSEN } from '@bieberkit/admin-core';
import type { ExportAsked, ExportFormat } from '@bieberkit/admin-core';
import { Alert, Button, Flex, Modal, Radio, Spin, Typography } from 'antd';
import { useState } from 'react';
import type { JSX } from 'react';
import { useLanguage, useT } from '../lib/language.tsx';
import { useExportRun } from '../lib/useExportRun.ts';
import type { ExportRun } from '../lib/useExportRun.ts';

export interface ExportSource {
  /** The kind of data: the name of an entity, or one that a module declares, such as `users.people`. */
  readonly definition: string;
  /** The filters and the sort of the list as it is on the screen. */
  readonly query: ExportAsked['query'];
  /** The ids of the chosen rows. */
  readonly chosen?: readonly string[];
}

const FORMATS: readonly ExportFormat[] = ['xlsx', 'csv'];

function Choice(props: {
  readonly name: string;
  readonly label: string;
  readonly value: string;
  readonly options: readonly { readonly value: string; readonly label: string; readonly disabled?: boolean }[];
  readonly onChange: (value: string) => void;
}): JSX.Element {
  return (
    <fieldset className="bk-export-choice">
      <legend>{props.label}</legend>
      <Radio.Group
        name={props.name}
        value={props.value}
        onChange={(event) => props.onChange(String(event.target.value))}
      >
        <Flex vertical gap={4}>
          {props.options.map((option) => (
            <Radio key={option.value} value={option.value} disabled={option.disabled === true}>
              {option.label}
            </Radio>
          ))}
        </Flex>
      </Radio.Group>
    </fieldset>
  );
}

function Body(props: ExportSource & { readonly run: ExportRun; readonly onClose: () => void }): JSX.Element {
  const { run, chosen = [] } = props;
  const { locale } = useLanguage();
  const t = useT();
  // A person who chose rows and asks for a file means those rows, as far as one export takes them.
  const fits = chosen.length > 0 && chosen.length <= MOST_CHOSEN;
  const [rows, setRows] = useState(fits ? 'chosen' : 'all');
  const [format, setFormat] = useState<ExportFormat>('xlsx');
  const { state } = run;
  const make = (): void =>
    run.start({
      definition: props.definition,
      format,
      query: props.query,
      language: locale,
      ...(rows === 'chosen' && fits ? { ids: chosen } : {}),
    });
  return (
    <Flex vertical gap={16}>
      {state.step === 'choose' ? (
        <>
          {chosen.length === 0 ? null : (
            <Choice
              name="bk-export-rows"
              label={t('export.what')}
              value={rows}
              onChange={setRows}
              options={[
                { value: 'all', label: t('export.all') },
                { value: 'chosen', label: t('export.chosen', { count: chosen.length }), disabled: !fits },
              ]}
            />
          )}
          {chosen.length > MOST_CHOSEN ? (
            <Alert type="info" showIcon title={t('export.tooManyChosen', { limit: MOST_CHOSEN })} />
          ) : null}
          <Choice
            name="bk-export-format"
            label={t('export.format')}
            value={format}
            onChange={(value) => setFormat(FORMATS.find((item) => item === value) ?? 'xlsx')}
            options={FORMATS.map((value) => ({ value, label: t(`export.${value}`) }))}
          />
          <Typography.Text type="secondary">{t('export.holds')}</Typography.Text>
        </>
      ) : null}
      {/* Always there, so that a screen reader says what appears in it. */}
      <div role="status">
        {state.step === 'preparing' ? (
          <Flex gap={12} align="center">
            <Spin />
            <span>
              {t('export.preparing')}
              {state.slow ? ` ${t('export.slow')}` : ''}
            </span>
          </Flex>
        ) : null}
        {state.step === 'ready' ? (
          <Alert type="success" showIcon role="none" title={t('export.ready', { count: state.rows })} />
        ) : null}
      </div>
      {state.step === 'failed' ? <Alert type="error" showIcon title={t(state.problem)} /> : null}
      <Flex gap={8} justify="flex-end" wrap>
        {state.step === 'preparing' ? (
          <Button onClick={props.onClose}>{t('export.stop')}</Button>
        ) : (
          <Button onClick={props.onClose}>{state.step === 'choose' ? t('common.cancel') : t('export.done')}</Button>
        )}
        {state.step === 'choose' ? (
          <Button type="primary" onClick={make}>
            {t('export.start')}
          </Button>
        ) : null}
        {state.step === 'ready' ? (
          <Button type="primary" onClick={run.download}>
            {t('export.download')}
          </Button>
        ) : null}
        {state.step === 'failed' ? (
          <Button type="primary" onClick={run.reset}>
            {t('export.retry')}
          </Button>
        ) : null}
      </Flex>
    </Flex>
  );
}

/** Mounted only while it is open, so that each time starts from the choice, and closing it cancels an export that still waits. */
function Open(props: ExportSource & { readonly onClose: () => void }): JSX.Element {
  const run = useExportRun();
  const t = useT();
  return (
    <Modal open title={t('export.title')} footer={null} onCancel={props.onClose}>
      <Body {...props} run={run} />
    </Modal>
  );
}

export function ExportDialog(
  props: ExportSource & { readonly open: boolean; readonly onClose: () => void },
): JSX.Element | null {
  const { open, ...rest } = props;
  return open ? <Open {...rest} /> : null;
}
