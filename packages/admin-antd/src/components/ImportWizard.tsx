/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/components/ImportWizard.tsx
 * @description The window of an import in four steps: the file, the columns, what the dry run found, and the run (IO-02, IO-03, UI-40).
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

import { importFileProblem, importProblem, importStep, templateAddress } from '@bieberkit/admin-core';
import type { ImportRights, ImportView, MessageKey } from '@bieberkit/admin-core';
import { Alert, Button, Drawer, Flex, Progress, Spin, Steps, Typography } from 'antd';
import { useState } from 'react';
import type { DragEvent, JSX } from 'react';
import { downloadFrom } from '../lib/download.ts';
import { useLanguage, useT } from '../lib/language.tsx';
import { useConfirm } from '../lib/useConfirm.ts';
import { useImport } from '../lib/useImport.ts';
import type { ImportFollow } from '../lib/useImport.ts';
import { Icon } from './icons.tsx';
import { columnName, ImportColumns } from './ImportColumns.tsx';

const ACCEPT = '.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const SHOWN_PROBLEMS = 10;
const STEPS = ['file', 'columns', 'result', 'run'] as const;

export interface ImportWizardProps {
  readonly definition: string;
  /** The words for the data, such as "Users". */
  readonly name: string;
  readonly rights: ImportRights;
  /** Said when a run is done, such as that new people are invited. */
  readonly doneNote?: string | undefined;
  /** Rows were written: the list behind is read again. */
  readonly onImported: () => void;
  readonly onClose: () => void;
}

function Busy(props: { readonly text: string }): JSX.Element {
  return (
    <Flex gap={12} align="center">
      <Spin />
      <span>{props.text}</span>
    </Flex>
  );
}

function ChooseFile(props: { readonly definition: string; readonly follow: ImportFollow }): JSX.Element {
  const t = useT();
  const { locale } = useLanguage();
  const [refused, setRefused] = useState<MessageKey>();
  const [over, setOver] = useState(false);
  const take = (file: File | undefined): void => {
    if (file === undefined) return;
    const wrong = importFileProblem(file);
    setRefused(wrong);
    if (wrong === undefined) props.follow.send(file, locale);
  };
  const drop = (event: DragEvent): void => {
    event.preventDefault();
    setOver(false);
    take(event.dataTransfer.files[0]);
  };
  if (props.follow.acting) return <Busy text={t('import.sending')} />;
  return (
    <Flex vertical gap={16}>
      <label
        className={over ? 'bk-import-drop bk-import-drop-over' : 'bk-import-drop'}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <Icon names={['upload']} size={24} />
        <span>{t('import.drop')}</span>
        {/* What is seen. The input under it is what a keyboard and a screen reader reach. */}
        <span className="bk-import-pick" aria-hidden="true">
          {t('import.choose')}
        </span>
        <input
          type="file"
          accept={ACCEPT}
          aria-label={t('import.choose')}
          onChange={(event) => {
            take(event.target.files?.[0]);
            // The same file may be chosen again after it was fixed.
            event.target.value = '';
          }}
        />
      </label>
      {refused === undefined ? null : <Alert type="error" showIcon title={t(refused)} />}
      <Flex vertical align="flex-start">
        {(['xlsx', 'csv'] as const).map((format) => (
          <Button key={format} type="link" href={templateAddress(props.definition, format, locale)} download>
            {t(`import.template.${format}`)}
          </Button>
        ))}
      </Flex>
    </Flex>
  );
}

function FailedFile(props: { readonly view: ImportView; readonly follow: ImportFollow }): JSX.Element | null {
  const t = useT();
  if (props.view.failedFile === undefined) return null;
  const save = async (): Promise<void> => {
    const file = await props.follow.failedFile();
    if (file !== undefined) downloadFrom(file.url, file.name);
  };
  return <Button onClick={() => void save()}>{t('import.failedFile')}</Button>;
}

function Problems(props: { readonly view: ImportView; readonly rights: ImportRights }): JSX.Element | null {
  const t = useT();
  const { locale } = useLanguage();
  if (props.view.problems.length === 0) return null;
  return (
    <section>
      <Typography.Title level={3} className="bk-import-heading">
        {t('import.problems')}
      </Typography.Title>
      <ul className="bk-import-problems">
        {props.view.problems.slice(0, SHOWN_PROBLEMS).map((problem) => (
          <li key={`${String(problem.row)}-${problem.column ?? ''}-${problem.message}`}>
            <strong>{t('import.row', { row: problem.row })}</strong>{' '}
            {problem.column === undefined ? '' : `${columnName(props.rights, problem.column, locale)}: `}
            {problem.message}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Result(props: {
  readonly view: ImportView;
  readonly rights: ImportRights;
  readonly follow: ImportFollow;
  readonly onBack: () => void;
}): JSX.Element {
  const t = useT();
  const { view, follow } = props;
  const passed = view.counts?.['passed'] ?? 0;
  const failed = view.counts?.['failed'] ?? 0;
  return (
    <Flex vertical gap={16}>
      <div role="status" className="bk-import-tally">
        <p className={passed > 0 ? 'bk-import-tally-passed' : ''}>{t('import.passed', { count: passed })}</p>
        <p className={failed > 0 ? 'bk-import-tally-failed' : ''}>{t('import.failedCount', { count: failed })}</p>
      </div>
      {passed === 0 ? <Alert type="warning" showIcon title={t('import.nothing')} /> : null}
      <Problems view={view} rights={props.rights} />
      <Flex gap={8} justify="space-between" wrap>
        <Flex gap={8} wrap>
          <Button onClick={follow.discard}>{t('import.discard')}</Button>
          <Button onClick={props.onBack}>{t('import.back')}</Button>
          <FailedFile view={view} follow={follow} />
        </Flex>
        <Button type="primary" disabled={passed === 0} loading={follow.acting} onClick={follow.run}>
          {t('import.run', { count: passed })}
        </Button>
      </Flex>
    </Flex>
  );
}

function Outcome(props: {
  readonly view: ImportView;
  readonly rights: ImportRights;
  readonly follow: ImportFollow;
  readonly doneNote?: string | undefined;
  readonly onClose: () => void;
}): JSX.Element {
  const t = useT();
  const { view, follow } = props;
  const ask = useConfirm();
  if (view.state === 'running') {
    const percent = view.rows === 0 ? 0 : Math.floor((view.processed / view.rows) * 100);
    const stop = async (): Promise<void> => {
      if (await ask({ title: t('import.cancelAsk'), confirm: t('import.cancel'), danger: true })) follow.stop();
    };
    return (
      <Flex vertical gap={16}>
        <span role="status">{t('import.running')}</span>
        <Progress percent={percent} aria-label={t('import.progress')} />
        <Flex justify="space-between" gap={8} wrap>
          <Button danger onClick={() => void stop()}>
            {t('import.cancel')}
          </Button>
          <Button onClick={props.onClose}>{t('export.done')}</Button>
        </Flex>
      </Flex>
    );
  }
  const counts = view.counts;
  return (
    <Flex vertical gap={16}>
      <div role="status">
        {view.state === 'done' ? <Alert type="success" showIcon role="none" title={t('import.done')} /> : null}
        {view.state === 'cancelled' ? <Alert type="info" showIcon role="none" title={t('import.cancelled')} /> : null}
      </div>
      {view.state === 'failed' ? <Alert type="error" showIcon title={t(importProblem(view.code))} /> : null}
      {counts?.['created'] === undefined ? null : (
        <ul className="bk-import-counts">
          <li>{t('import.created', { count: counts['created'] })}</li>
          <li>{t('import.updated', { count: counts['updated'] ?? 0 })}</li>
          <li>{t('import.skipped', { count: counts['skipped'] ?? 0 })}</li>
          <li>{t('import.failedCount', { count: counts['failed'] ?? 0 })}</li>
        </ul>
      )}
      {view.state === 'done' && props.doneNote !== undefined && (counts?.['created'] ?? 0) > 0 ? (
        <Typography.Text type="secondary">{props.doneNote}</Typography.Text>
      ) : null}
      <Problems view={view} rights={props.rights} />
      <Flex gap={8} justify="space-between" wrap>
        <Flex gap={8} wrap>
          <Button onClick={follow.again}>{t('import.again')}</Button>
          <FailedFile view={view} follow={follow} />
        </Flex>
        <Button type="primary" onClick={props.onClose}>
          {t('export.done')}
        </Button>
      </Flex>
    </Flex>
  );
}

function Body(props: ImportWizardProps & { readonly follow: ImportFollow }): JSX.Element {
  const t = useT();
  const { follow, rights } = props;
  const { view, id } = follow;
  // The columns again after a dry run, until another is asked for.
  const [editing, setEditing] = useState<string>();
  const at = view === undefined ? { step: 'file' as const, busy: false } : importStep(view.state);
  const back = at.step === 'result' && !at.busy && editing === id;
  const step = back ? 'columns' : at.step;
  let body: JSX.Element;
  if (follow.finding || (id !== undefined && view === undefined)) body = <Busy text={t('import.reading')} />;
  else if (view === undefined || step === 'file') body = <ChooseFile definition={props.definition} follow={follow} />;
  else if (step === 'columns')
    body =
      at.busy && !back ? (
        <Busy text={t('import.reading')} />
      ) : (
        <ImportColumns
          key={id}
          rights={rights}
          view={view}
          acting={follow.acting}
          onCheck={(mapping, policy) => {
            setEditing(undefined);
            follow.check(mapping, policy);
          }}
          onDiscard={follow.discard}
        />
      );
  else if (step === 'result')
    body = at.busy ? (
      <Busy text={t('import.checking')} />
    ) : (
      <Result view={view} rights={rights} follow={follow} onBack={() => setEditing(id)} />
    );
  else body = <Outcome view={view} rights={rights} follow={follow} doneNote={props.doneNote} onClose={props.onClose} />;
  return (
    <Flex vertical gap={24}>
      {/* The four names under their numbers, also in a narrow window, where a list of them would fill it. */}
      <Steps
        size="small"
        responsive={false}
        titlePlacement="vertical"
        current={STEPS.indexOf(step)}
        items={STEPS.map((name) => ({ title: t(`import.step.${name}`) }))}
      />
      {follow.problem === undefined ? null : <Alert type="error" showIcon title={t(follow.problem)} />}
      {body}
    </Flex>
  );
}

/** Read only when somebody opens it, so that the admin does not carry it before. */
export default function ImportWizard(props: ImportWizardProps): JSX.Element {
  const t = useT();
  const follow = useImport(props.definition, props.onImported);
  return (
    <Drawer open size="large" title={t('import.title', { name: props.name })} onClose={props.onClose}>
      <Body {...props} follow={follow} />
    </Drawer>
  );
}
