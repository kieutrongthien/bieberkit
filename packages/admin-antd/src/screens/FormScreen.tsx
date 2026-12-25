/**
 * BieberKit
 *
 * @file        packages/admin-antd/src/screens/FormScreen.tsx
 * @description The generic form of an entity: a control for each field of its metadata, the checks of the API shown at the field, and a stale version shown as what it is (UI-03, UI-18, API-13).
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

import {
  AdminApiError,
  allows,
  bodyOf,
  clearDraft,
  draftKey,
  errorText,
  formFieldsOf,
  viewedOnly,
  editableInline,
  initialLines,
  initialValues,
  isDirty,
  labelOf,
  lineProblems,
  linesBody,
  linesChanged,
  loadDraft,
  loadDraftRecord,
  prefillOf,
  reapply,
  reapplyLines,
  readOnlyOf,
  relatedOf,
  saveDraft,
  shortcutOf,
  statesOf,
} from '@bieberkit/admin-core';
import type { Line, LineConflict, MetaEntity, MetaInline, MetaTransition, Row } from '@bieberkit/admin-core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { PrintButton } from '../components/PrintButton.tsx';
import { useOpenedFrom } from '../lib/opened-from.ts';
import { useLeaveGuard } from '../lib/useLeaveGuard.ts';
import { Alert, App, Button, Card, Descriptions, Form, Result, Space, Table, Tabs } from 'antd';
import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import { Control, fromControl, lineControlId, lineProblemsOf, problemFields, rulesOf, toControl } from './controls.tsx';
import type { RefusedLine } from './controls.tsx';
import { useClient, useEntity, useMeta } from '../lib/context.ts';
import { RowMoves } from './moves.tsx';
import { FormSection } from '../components/FormSection.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { SaveBar } from '../components/SaveBar.tsx';
import { useEntityWords } from '../lib/useEntityWords.ts';
import { LinesEditor } from './Lines.tsx';
import { RelatedRows } from './Related.tsx';
import { usePluginText } from '../lib/hooks.ts';
import { useLanguage, useT } from '../lib/language.tsx';
import type { RecordTabProps, ScreenProps } from '../slots/slot-props.ts';
import { Slot, useAllowed, useRegistry } from '../slots/slots.tsx';
import { useFieldNames } from '../slots/useFieldNames.ts';

/** Whether the focus is in a place where a key is typed. */
const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable);

const isSession = (value: unknown): value is { readonly id: string } =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'id') === 'string';

interface Difference {
  readonly key: string;
  readonly name: string;
  readonly mine: string;
  readonly theirs: string;
}

/** What differs between the form and the record as others left it. */
function Differences(props: { readonly rows: readonly Difference[] }): JSX.Element {
  const t = useT();
  return (
    <Table<Difference>
      size="small"
      pagination={false}
      rowKey="key"
      dataSource={[...props.rows]}
      columns={[
        { title: t('conflict.field'), dataIndex: 'name' },
        { title: t('conflict.mine'), dataIndex: 'mine' },
        { title: t('conflict.theirs'), dataIndex: 'theirs' },
      ]}
    />
  );
}

function Editor(props: {
  readonly entity: MetaEntity;
  readonly row?: Row | undefined;
  readonly prefill?: Readonly<Record<string, string>>;
}): JSX.Element {
  const { entity } = props;
  const client = useClient();
  const words = useEntityWords();
  /** The name of a field of this entity, by its key. */
  const nameOf = (key: string): string => {
    const found = entity.fields.find((field) => field.key === key);
    return words.field(entity.name, found ?? { key, kind: 'string' });
  };
  const queries = useQueryClient();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const t = useT();
  const { locale } = useLanguage();
  const [form] = Form.useForm<Record<string, unknown>>();
  // The row that the person opened. After a conflict it is the row of the others, which is the one that the next save is checked against.
  const [base, setBase] = useState<Row | undefined>(props.row);
  const [conflict, setConflict] = useState<Row | undefined>();
  // The names that plugins give for values of the record, and of the record of the others after a conflict (UI-35).
  const nameFor = useFieldNames(
    entity.fields,
    [base, conflict].filter((one) => one !== undefined),
  );
  /** A value as the page writes it: by a name that a plugin gives, else by the kind of the field of that key. */
  const shown = (key: string, value: unknown): string => {
    const field = entity.fields.find((one) => one.key === key);
    return nameFor(field ?? {}, value) ?? words.value(field ?? { kind: 'string' }, value);
  };
  /** A line in one text: its values, or that it was removed. */
  const lineText = (inline: MetaInline, line: unknown): string =>
    line === undefined
      ? t('conflict.lineRemoved')
      : inline.fields
          .map((field) => words.value(field, Reflect.get(Object(line), field.key)))
          .filter((value) => value !== '')
          .join(', ');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  // The lines that the form edits with the record, by collection, and whether a first try to save has shown what is wrong with them.
  const [lines, setLines] = useState<Record<string, readonly Line[]>>(() => initialLines(entity, props.row));
  const [tried, setTried] = useState(false);
  /** What the server said about the lines at the last save. It goes from a line when the line changes. */
  const [refused, setRefused] = useState<readonly RefusedLine[]>([]);
  const collections = editableInline(entity);
  const startLines = initialLines(entity, base);
  /** The collections whose lines are not what the form started from. */
  const changedLines = (now: Readonly<Record<string, readonly Line[]>> = lines): Set<string> =>
    new Set(
      collections
        .filter((inline) => linesChanged(inline, startLines[inline.name] ?? [], now[inline.name] ?? []))
        .map((inline) => inline.name),
    );
  const leaving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const where = entity.path.replace('/api/v1/', '');
  // Where a save and a cancel go: the address that the form was opened from, with the page and the filters of the list, else the list.
  const list = `/${where}`;
  const from = useOpenedFrom() ?? { to: list, search: {} };
  const updating = base !== undefined;
  const fields = formFieldsOf(entity);
  const canSave = updating ? allows(entity, 'update') : allows(entity, 'create');
  // A record that cannot be changed is read: its values as text, under its own name, and no field to fill in (UI-03).
  const viewing = updating && !canSave;
  const initial = updating ? initialValues(entity, base) : { ...initialValues(entity), ...props.prefill };
  const meta = useMeta();
  const controls = (values: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(fields.map((field) => [field.key, toControl(field, values[field.key])]));
  /** What the controls hold, as the API takes it. A control that was not changed gives the value that it started from. */
  const taken = (held: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(fields.map((field) => [field.key, fromControl(field, held[field.key], initial[field.key])]));
  const session = queries.getQueryData(['session']);
  const key = draftKey(
    entity.name,
    base === undefined ? undefined : String(base['id']),
    isSession(session) ? session.id : 'anonymous',
  );
  // A draft rests in the browser, so a field that is personal or encrypted never goes into it (UI-17, PDP-01).
  const skip = new Set(
    fields.filter((field) => field.pii === true || field.encrypted === true).map((field) => field.key),
  );
  const [draft, setDraft] = useState(() => {
    const values = loadDraft(window.localStorage, key, Date.now());
    return values === undefined ? undefined : { ...loadDraftRecord(window.localStorage, key, Date.now()), values };
  });
  /** What others changed since the draft was kept and the draft changed too: told when it is restored. */
  const [overlaps, setOverlaps] = useState<readonly Difference[]>([]);
  const nameOfLines = (inline: MetaInline): string => labelOf({ ...entity, label: inline.label }, locale);
  const lineDifferences = (inline: MetaInline, conflicts: readonly LineConflict[]): Difference[] =>
    conflicts.map((item) => {
      const field = inline.fields.find((one) => one.key === item.field);
      const side = (value: unknown): string =>
        field === undefined ? lineText(inline, value) : words.value(field, value);
      return {
        key: `${inline.name}.${item.id}.${item.field ?? ''}`,
        name:
          field === undefined ? nameOfLines(inline) : `${nameOfLines(inline)}: ${words.field(inline.entity, field)}`,
        mine: side(item.mine),
        theirs: side(item.theirs),
      };
    });
  /** The draft on top of the record as it is now, or `undefined` when it would change nothing. */
  const restored = ((): { values: Row; lines: Record<string, readonly Line[]>; overlaps: Difference[] } | undefined => {
    if (draft === undefined) return undefined;
    // A draft of an older version has no `base`, and then its values are taken as they are.
    const merged =
      draft.base === undefined
        ? { values: { ...initial, ...draft.values }, conflicts: [] }
        : reapply(draft.base, draft.values, initial);
    const merges = collections.flatMap((inline) => {
      const mine = draft.lines?.[inline.name];
      const now = startLines[inline.name] ?? [];
      return mine === undefined
        ? []
        : [{ inline, now, ...reapplyLines(inline, draft.baseLines?.[inline.name] ?? [], mine, now) }];
    });
    if (!isDirty(initial, merged.values) && !merges.some((one) => linesChanged(one.inline, one.now, one.lines)))
      return undefined;
    return {
      values: merged.values,
      lines: Object.fromEntries(merges.map((one) => [one.inline.name, one.lines])),
      overlaps: [
        ...merged.conflicts.map((item) => ({
          key: item.key,
          name: nameOf(item.key),
          mine: shown(item.key, item.mine),
          theirs: shown(item.key, item.theirs),
        })),
        ...merges.flatMap((one) => lineDifferences(one.inline, one.conflicts)),
      ],
    };
  })();

  const current = (): Record<string, unknown> =>
    taken(Object.fromEntries(fields.map((field) => [field.key, form.getFieldValue(field.key)])));
  // What the form shows and asks for follows what it holds, so a change of one field can show or hide another (UI-11).
  const watched: Record<string, unknown> | undefined = Form.useWatch([], form);
  const states = statesOf(fields, taken(watched ?? controls(initial)));

  const editLines = (name: string, next: readonly Line[]): void => {
    const all = { ...lines, [name]: next };
    setLines(all);
    const before = lines[name] ?? [];
    setRefused(
      refused.filter((one) => one.collection !== name || (one.index >= 0 && before[one.index] === next[one.index])),
    );
    keepDraft(current(), all);
  };

  /** A draft is kept a moment after the last key, and goes when the form is the same as the row again. */
  const keepDraft = (values: Row, all: Readonly<Record<string, readonly Line[]>>): void => {
    const touched = changedLines(all);
    const now = isDirty(initial, values) || touched.size > 0;
    setDirty(now);
    // The lines of a collection with a personal or encrypted field do not rest in the browser either (PDP-01).
    const kept = collections.filter(
      ({ name, fields: held }) =>
        touched.has(name) && !held.some((field) => field.pii === true || field.encrypted === true),
    );
    const linesFrom = (source: Readonly<Record<string, readonly Line[]>>): Record<string, readonly Line[]> =>
      Object.fromEntries(kept.map(({ name }) => [name, source[name] ?? []]));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (now)
        saveDraft(window.localStorage, key, values, Date.now(), skip, {
          base: initial,
          lines: linesFrom(all),
          baseLines: linesFrom(startLines),
        });
      else clearDraft(window.localStorage, key);
    }, 600);
  };

  const changed = (): void => keepDraft(current(), lines);

  // Leaving with changes asks first, in the application and in the browser (UI-17).
  useLeaveGuard(dirty, leaving);

  const submit = (): void => form.submit();
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      const shortcut = shortcutOf({
        key: event.key,
        ctrl: event.ctrlKey,
        meta: event.metaKey,
        alt: event.altKey,
        shift: event.shiftKey,
        typing: isTyping(event.target),
      });
      if (shortcut === 'save' && canSave) {
        event.preventDefault();
        submit();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  /** The focus goes to the first control that has a problem: a field of the record, else a field of a line. */
  const focusProblem = (
    name: string | undefined,
    line: { collection: string; index: number; field: string } | undefined,
  ): void => {
    if (name !== undefined) form.scrollToField(name, { focus: true });
    else if (line !== undefined)
      document.getElementById(lineControlId(line.collection, line.index, line.field))?.focus();
  };

  /** Puts what the API refused where the person can see it: at the field, at the line, or in a message when it has neither. */
  const showProblems = (problems: AdminApiError['problems']): void => {
    const names = collections.map((inline) => inline.name);
    const ofLines = lineProblemsOf(problems, names);
    setRefused(ofLines);
    const drawn = fields.map((field) => field.key).filter((name) => states.visible.has(name));
    const named = problemFields(
      problems.filter((problem) => lineProblemsOf([problem], names).length === 0),
      fields.map((field) => field.key),
    );
    const atFields = named.filter((one) => drawn.includes(one.name));
    form.setFields(atFields);
    for (const one of named.filter((item) => !drawn.includes(item.name)))
      void message.error(
        ['', 'body'].includes(one.name) ? one.errors.join(' ') : `${nameOf(one.name)}: ${one.errors.join(' ')}`,
      );
    const line = ofLines.find((one) => one.index >= 0 && one.field !== undefined);
    focusProblem(
      drawn.find((name) => atFields.some((one) => one.name === name)),
      line?.field === undefined ? undefined : { ...line, field: line.field },
    );
  };

  const save = async (values: Record<string, unknown>): Promise<void> => {
    setBusy(true);
    setConflict(undefined);
    setRefused([]);
    const converted = taken(values);
    try {
      // A field that its condition hides is not sent: the server would drop it, and a clear of a hidden field would be a write (UI-11).
      const { visible } = statesOf(fields, converted);
      const body = Object.fromEntries(
        Object.entries(bodyOf(entity, converted, updating)).filter(([name]) => visible.has(name)),
      );
      // A line that the API would refuse is shown, and nothing is sent.
      setTried(true);
      const invalid = collections.flatMap((inline) =>
        (lines[inline.name] ?? []).flatMap((line, index) =>
          lineProblems(inline, line).map((problem) => ({ collection: inline.name, index, field: problem.key })),
        ),
      );
      if (invalid.length > 0) {
        void message.error(t('lines.invalid'));
        focusProblem(undefined, invalid[0]);
        return;
      }
      Object.assign(
        body,
        linesBody(
          entity,
          lines,
          base === undefined ? new Set(collections.map((inline) => inline.name)) : changedLines(),
        ),
      );
      if (base === undefined) await client.create(entity, body);
      else await client.update(entity, String(base['id']), body, Number(base['version']));
      await queries.invalidateQueries({ queryKey: ['list', entity.name] });
      clearTimeout(timer.current);
      clearDraft(window.localStorage, key);
      leaving.current = true;
      void message.success(t('form.saved'));
      await navigate(from);
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 412) {
        // The row of a 412 has no lines, so the record is read again: what others did to its lines is a part of the conflict.
        await client.get(entity, String(base?.['id'])).then(setConflict, () => message.error(errorText(t, error)));
      } else if (error instanceof AdminApiError && error.problems.length > 0) {
        showProblems(error.problems);
      } else {
        void message.error(errorText(t, error));
      }
    } finally {
      setBusy(false);
    }
  };

  const theirs = conflict === undefined ? {} : initialValues(entity, conflict);
  const merge = conflict === undefined ? undefined : reapply(initial, current(), theirs);
  const differing =
    merge === undefined ? [] : fields.filter((field) => isDirty({ v: current()[field.key] }, { v: theirs[field.key] }));
  const theirLines = conflict === undefined ? {} : initialLines(entity, conflict);
  const lineMerges =
    conflict === undefined
      ? []
      : (entity.inline ?? []).map((inline) => {
          const [mine, others] = [lines[inline.name] ?? [], theirLines[inline.name] ?? []];
          return { inline, mine, others, ...reapplyLines(inline, startLines[inline.name] ?? [], mine, others) };
        });
  /** What the box says about the lines: the collections that differ, and in each what both sides changed. */
  const lineRows = lineMerges
    .filter(({ inline, mine, others }) => linesChanged(inline, others, mine))
    .flatMap(({ inline, mine, others, conflicts }) => {
      return [
        {
          key: inline.name,
          name: nameOfLines(inline),
          mine: t('conflict.lines', { count: mine.length }),
          theirs: t('conflict.lines', { count: others.length }),
        },
        ...lineDifferences(inline, conflicts),
      ];
    });
  // Who changed it is an id in the row: a plugin may give the name, and without one nobody is helped by the id (R2).
  const editor = nameFor(entity.fields.find((field) => field.key === 'updatedBy') ?? {}, conflict?.['updatedBy']);
  const who = editor === undefined || ['', '—', '…'].includes(editor) ? t('conflict.unknownUser') : editor;
  const when = words.value({ kind: 'dateTime' }, conflict?.['updatedAt']);

  const takeTheirs = (): void => {
    if (conflict === undefined) return;
    setBase(conflict);
    form.setFieldsValue(controls(theirs));
    setOverlaps([]);
    clearTimeout(timer.current);
    clearDraft(window.localStorage, key);
    setDirty(false);
    setConflict(undefined);
    setLines(theirLines);
    setTried(false);
    setRefused([]);
  };
  const keepMine = (): void => {
    if (conflict === undefined || merge === undefined) return;
    setBase(conflict);
    form.setFieldsValue(controls(merge.values));
    setLines(Object.fromEntries(lineMerges.map((merged) => [merged.inline.name, merged.lines])));
    setConflict(undefined);
    setDirty(true);
  };

  /** A move of the state field from the detail: the row of the answer is the row that the form is checked against from now on. */
  const moveHere = async (row: Row, transition: MetaTransition, input?: Row): Promise<boolean> => {
    try {
      const answer = await client.transition(entity, String(row['id']), transition.name, Number(row['version']), input);
      // The answer of a move holds the fields of the record and not its lines, which a move leaves as they were.
      const kept = Object.fromEntries(
        (entity.inline ?? []).flatMap(({ name }) => (base?.[name] === undefined ? [] : [[name, base[name]]])),
      );
      const saved: Row = { ...kept, ...answer };
      // What was typed and not saved stays, and every other field takes what the move gave it.
      form.setFieldsValue(controls(reapply(initial, current(), initialValues(entity, saved)).values));
      setBase(saved);
      void message.success(t('list.moved', { name: words.choice(transition.name) }));
      await queries.invalidateQueries({ queryKey: ['list', entity.name] });
      return true;
    } catch (error) {
      void message.error(errorText(t, error));
      return false;
    }
  };
  const computed = base === undefined ? [] : readOnlyOf(entity, base);
  const id = base === undefined ? undefined : String(base['id']);
  const related = meta.data === undefined ? [] : relatedOf(meta.data, entity);
  // The tabs that plugins add to the detail of this entity, or of every entity (UI-35).
  const text = usePluginText();
  const added = useAllowed(useRegistry().recordTabs).filter((tab) => tab.entity === '*' || tab.entity === entity.name);

  const details = (
    <>
      {base === undefined || (computed.length === 0 && (entity.transitions ?? []).length === 0) ? null : (
        <Space orientation="vertical" style={{ width: '100%', marginBottom: 16, marginTop: viewing ? 12 : 0 }}>
          {computed.length === 0 ? null : (
            <Descriptions
              size="small"
              column={{ xs: 1, sm: 2 }}
              {...(viewing ? {} : { title: t('detail.computed') })}
              items={computed.map((item) => ({
                key: item.key,
                label: nameOf(item.key),
                children: shown(item.key, item.value),
              }))}
            />
          )}
          <Space wrap>
            <RowMoves entity={entity} row={base} move={moveHere} />
          </Space>
        </Space>
      )}
      {conflict === undefined ? null : (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message={t('form.conflictTitle')}
          description={
            <Space orientation="vertical" style={{ width: '100%' }}>
              {when === '' ? null : <span>{t('conflict.changedBy', { who, when })}</span>}
              {differing.length + lineRows.length === 0 ? null : (
                <Differences
                  rows={[
                    ...differing.map((field) => ({
                      key: field.key,
                      name: nameOf(field.key),
                      mine: shown(field.key, current()[field.key]),
                      theirs: shown(field.key, theirs[field.key]),
                    })),
                    ...lineRows,
                  ]}
                />
              )}
              <Space wrap>
                <Button type="primary" onClick={keepMine}>
                  {t('conflict.keepMine')}
                </Button>
                <Button onClick={takeTheirs}>{t('conflict.takeTheirs')}</Button>
              </Space>
            </Space>
          }
        />
      )}
      {restored === undefined ? null : (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message={t('form.draftFound')}
          {...(updating && draft?.base === undefined ? { description: t('form.draftOld') } : {})}
          action={
            <Space>
              <Button
                size="small"
                type="primary"
                onClick={() => {
                  form.setFieldsValue(controls(restored.values));
                  setLines({ ...lines, ...restored.lines });
                  setOverlaps(restored.overlaps);
                  setDraft(undefined);
                  setDirty(true);
                }}
              >
                {t('form.draftRestore')}
              </Button>
              <Button
                size="small"
                onClick={() => {
                  clearDraft(window.localStorage, key);
                  setDraft(undefined);
                }}
              >
                {t('form.draftDiscard')}
              </Button>
            </Space>
          }
        />
      )}
      {overlaps.length === 0 ? null : (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message={t('form.draftConflicts')}
          description={<Differences rows={overlaps} />}
        />
      )}
      <Form<Record<string, unknown>>
        form={form}
        layout="vertical"
        initialValues={controls(initial)}
        scrollToFirstError={{ focus: true }}
        onValuesChange={changed}
        onFinish={(values) => void save(values)}
      >
        {viewing ? null : (
          <FormSection title={t('detail.details')}>
            {fields
              .filter((field) => states.visible.has(field.key))
              .map((field) => (
                <Form.Item
                  key={field.key}
                  label={nameOf(field.key)}
                  name={field.key}
                  required={states.required.has(field.key)}
                  valuePropName={field.widget === 'switch' ? 'checked' : 'value'}
                  rules={rulesOf({ ...field, required: states.required.has(field.key) }, t)}
                >
                  <Control field={field} entity={entity.name} />
                </Form.Item>
              ))}
          </FormSection>
        )}
        {collections.map((inline) => (
          <FormSection key={inline.name} title={labelOf({ ...entity, label: inline.label }, locale)}>
            <LinesEditor
              inline={inline}
              lines={lines[inline.name] ?? []}
              checked={tried}
              refused={refused.filter((one) => one.collection === inline.name)}
              onChange={(next) => editLines(inline.name, next)}
            />
          </FormSection>
        ))}
        {/* A new record has its buttons under it; a change is saved from the bar that shows while there is one (UI-40). */}
        {updating ? (
          // What Enter submits: a form with one field has no other button.
          <button type="submit" hidden disabled={!canSave} aria-hidden="true" tabIndex={-1} />
        ) : (
          <Space style={{ paddingTop: 20 }}>
            {canSave ? (
              <Button type="primary" htmlType="submit" loading={busy}>
                {t('form.save')}
              </Button>
            ) : null}
            <Button onClick={() => void navigate(from)}>{t('common.cancel')}</Button>
          </Space>
        )}
      </Form>
    </>
  );

  // What names the record to a person, under the title of the page.
  const titled = base === undefined || entity.title === undefined ? '' : shown(entity.title, base[entity.title]);
  const discard = (): void => {
    form.setFieldsValue(controls(initial));
    setLines(startLines);
    setTried(false);
    setRefused([]);
    setOverlaps([]);
    clearTimeout(timer.current);
    clearDraft(window.localStorage, key);
    setDirty(false);
  };
  return (
    <>
      <PageHeader
        title={
          viewing
            ? titled || labelOf(entity, locale)
            : t(updating ? 'form.edit' : 'form.new', { name: labelOf(entity, locale) })
        }
        back={{ to: list, ...(from.to === list ? { search: from.search } : {}), label: labelOf(entity, locale) }}
        {...(titled === '' || viewing ? {} : { description: titled })}
        {...(id === undefined ? {} : { actions: <PrintButton entity={entity.name} id={id} /> })}
      />
      <Card>
        {id === undefined ? (
          details
        ) : (
          <Tabs
            type="card"
            className="bk-tabs"
            items={[
              { key: 'details', label: t('detail.details'), children: details },
              ...related.map((item) => ({
                key: `${item.entity.name}.${item.via.key}`,
                label: labelOf(item.entity, locale),
                children: <RelatedRows related={item} id={id} />,
              })),
              ...added.map((tab) => ({
                key: `${tab.plugin}/${tab.id}`,
                label: text(tab.title),
                children: (
                  <Slot
                    name={`${tab.plugin}/${tab.id}`}
                    load={tab.load}
                    given={{ entity, id, row: base } satisfies RecordTabProps}
                  />
                ),
              })),
            ]}
          />
        )}
      </Card>
      <SaveBar bare dirty={updating && canSave && dirty} busy={busy} onSave={submit} onDiscard={discard} />
    </>
  );
}

export function FormScreen(): JSX.Element {
  const { entity, loading } = useEntity();
  const t = useT();
  const params = useParams({ strict: false });
  const client = useClient();
  const id = params.id;
  // The hook is called whatever the metadata holds, so that the order of the hooks does not change when it arrives.
  const replacement = useAllowed(useRegistry().screens).find(
    (screen) => screen.replace === `form:${entity?.name ?? ''}`,
  );
  const search: Readonly<Record<string, unknown>> = useSearch({ strict: false });
  const row = useQuery({
    queryKey: ['row', entity?.name, id],
    queryFn: () => (entity === undefined || id === undefined ? Promise.resolve({}) : client.get(entity, id)),
    enabled: entity !== undefined && id !== undefined,
    // The form starts from the row that it is given first, so a row from an earlier visit would be edited as if it were the row of now.
    gcTime: 0,
  });
  // A query that is not enabled stays pending, so only a row that is being read is waited for.
  if (loading || (id !== undefined && row.isPending)) return <Card loading />;
  if (entity === undefined || !entity.can.read) return <Result status="404" title={t('form.missing')} />;
  if (row.isError) return <Result status="error" title={t('form.rowLoadError')} subTitle={errorText(t, row.error)} />;
  if (replacement !== undefined)
    return (
      <Slot
        name={`${replacement.plugin}/${replacement.id}`}
        load={replacement.load}
        given={{ entity, row: row.data } satisfies ScreenProps}
      />
    );
  return (
    <Editor
      key={id ?? 'new'}
      entity={id !== undefined && !allows(entity, 'update') ? viewedOnly(entity) : entity}
      {...(id === undefined ? { prefill: prefillOf(formFieldsOf(entity), search) } : { row: row.data })}
    />
  );
}
